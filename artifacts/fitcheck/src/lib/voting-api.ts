import { request } from './request';

export interface VotingRoom {
  id: string;
  productIds: string[];
  outfitId?: string;
  tryOnImage?: string;
  creatorLabel: string;
  createdAt: string;
}

export type Reaction = 'fire' | 'yes' | 'nah';

export interface Tally {
  fire: number;
  yes: number;
  nah: number;
}

export interface Comment {
  voterId: string;
  voterName: string;
  reaction: Reaction;
  comment: string;
  updatedAt: string;
}

export function createVotingRoom(params: {
  productIds: string[];
  outfitId?: string;
  tryOnImage?: string;
  creatorLabel?: string;
  creatorVoterId: string;
}): Promise<VotingRoom> {
  return request('/api/voting/rooms', { method: 'POST', json: params });
}

export function fetchVotingRoom(roomId: string, voterId: string): Promise<{
  room: VotingRoom;
  tally: Tally;
  totalVoters: number;
  comments: Comment[];
  myReaction: Reaction | null;
  myComment: string | null;
  isCreator: boolean;
}> {
  return request(`/api/voting/rooms/${roomId}?voterId=${encodeURIComponent(voterId)}`);
}
