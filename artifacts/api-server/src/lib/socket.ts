import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { VotingRoomModel } from "@workspace/db";
import { computeTally, extractComments, isReaction } from "./voting-tally";
import { containsProfanity } from "./profanity-filter";
import { logger } from "./logger";

const MAX_COMMENT_LENGTH = 280;

interface CastVoteAck {
  ok: boolean;
  commentRejected?: boolean;
}

// Anyone can send anything over a socket, and an error thrown in a handler takes
// the whole server down, so nothing in a message is trusted to be the right type.
function readFields(payload: unknown): Record<string, unknown> {
  return typeof payload === "object" && payload !== null ? (payload as Record<string, unknown>) : {};
}

function readText(value: unknown, maxLength: number): string | undefined {
  return typeof value === "string" ? value.trim().slice(0, maxLength) || undefined : undefined;
}

function presenceCount(io: SocketIOServer, roomId: string): number {
  return io.sockets.adapter.rooms.get(roomId)?.size ?? 0;
}

export function attachSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    path: "/api/socket.io",
    cors: { origin: "*" },
  });

  io.on("connection", (socket) => {
    socket.on("voting:join", (payload: unknown) => {
      const { roomId } = readFields(payload);
      if (typeof roomId !== "string" || !roomId) return;
      socket.join(roomId);
      io.to(roomId).emit("voting:presence", { count: presenceCount(io, roomId) });
    });

    socket.on("voting:cast", async (payload: unknown, ack?: unknown) => {
      const reply = (response: CastVoteAck) => {
        if (typeof ack === "function") ack(response);
      };
      const { roomId, voterId, voterName, reaction, comment } = readFields(payload);
      if (typeof roomId !== "string" || !roomId || typeof voterId !== "string" || !voterId || !isReaction(reaction)) {
        reply({ ok: false });
        return;
      }

      const rawComment = readText(comment, MAX_COMMENT_LENGTH);
      const commentRejected = Boolean(rawComment && containsProfanity(rawComment));
      const trimmedComment = commentRejected ? undefined : rawComment;
      const trimmedName = readText(voterName, 40);

      try {
        const existingRoom = await VotingRoomModel.findOne({ id: roomId }, { creatorVoterId: 1 }).lean();
        if (!existingRoom || existingRoom.creatorVoterId === voterId) {
          reply({ ok: false });
          return;
        }

        const now = new Date().toISOString();
        // Only touch the comment field when we have a clean one to write — leaves
        // a voter's previously-posted comment intact if a later rejected one comes in.
        const setFields: Record<string, unknown> = {
          "voters.$.reaction": reaction,
          "voters.$.updatedAt": now,
          "voters.$.voterName": trimmedName,
        };
        if (trimmedComment !== undefined) setFields["voters.$.comment"] = trimmedComment;

        let room = await VotingRoomModel.findOneAndUpdate(
          { id: roomId, "voters.voterId": voterId },
          { $set: setFields },
          { new: true },
        );

        if (!room) {
          room = await VotingRoomModel.findOneAndUpdate(
            { id: roomId },
            { $push: { voters: { voterId, voterName: trimmedName, reaction, comment: trimmedComment, updatedAt: now } } },
            { new: true },
          );
        }

        if (!room) {
          reply({ ok: false });
          return;
        }

        io.to(roomId).emit("voting:tally", {
          tally: computeTally(room.voters),
          totalVoters: room.voters.length,
          comments: extractComments(room.voters),
        });
        reply({ ok: true, commentRejected });
      } catch (err) {
        logger.error({ err }, "Failed to record vote");
        reply({ ok: false });
      }
    });

    socket.on("disconnecting", () => {
      for (const roomId of socket.rooms) {
        if (roomId === socket.id) continue;
        // Size hasn't been decremented yet at this point, so subtract this socket.
        io.to(roomId).emit("voting:presence", { count: Math.max(0, presenceCount(io, roomId) - 1) });
      }
    });
  });

  return io;
}
