import { useEffect, useRef, useState } from 'react';
import { useRoute } from 'wouter';
import { io, type Socket } from 'socket.io-client';
import { useProducts } from '../hooks/use-catalog';
import { useIdentity } from '../hooks/use-identity';
import { fetchVotingRoom, type Comment, type Reaction, type Tally, type VotingRoom } from '../lib/voting-api';
import { AgeGate, hasAgeAck } from '../components/AgeGate';
import { Button } from '@/components/ui/button';
import { PageEmpty, PageLoading } from '../components/PageState';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';

const REACTIONS: { key: Reaction; label: string }[] = [
  { key: 'fire', label: 'Fire' },
  { key: 'yes', label: 'Yes' },
  { key: 'nah', label: 'Nah' },
];

// Where each piece of a flat outfit is pasted; past four, pieces fall into a grid.
const SPOTS = [
  'left-0 top-0 w-[56%] -rotate-1',
  'right-0 top-[4%] w-[46%] z-10',
  'left-[7%] bottom-0 w-[46%] z-20 rotate-1',
  'right-[4%] bottom-[2%] w-[40%] z-20 -rotate-2',
];

const MAX_COMMENT_LENGTH = 280;

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString();
}

export default function VoteRoom() {
  const [, params] = useRoute('/vote/:roomId');
  const roomId = params?.roomId;
  const identity = useIdentity();
  const userId = identity?.userId;
  const { products: allProducts, isLoading: productsLoading } = useProducts();

  const [room, setRoom] = useState<VotingRoom | null>(null);
  const [tally, setTally] = useState<Tally>({ fire: 0, yes: 0, nah: 0 });
  const [totalVoters, setTotalVoters] = useState(0);
  const [comments, setComments] = useState<Comment[]>([]);
  const [myReaction, setMyReaction] = useState<Reaction | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [commentSent, setCommentSent] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [presence, setPresence] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(hasAgeAck);

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!roomId || !userId) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    fetchVotingRoom(roomId, userId)
      .then((data) => {
        if (cancelled) return;
        setRoom(data.room);
        setTally(data.tally);
        setTotalVoters(data.totalVoters);
        setComments(data.comments);
        setMyReaction(data.myReaction);
        setCommentDraft(data.myComment ?? '');
        setIsCreator(data.isCreator);
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [roomId, userId]);

  useEffect(() => {
    if (!roomId) return;

    const socket = io({ path: '/api/socket.io' });
    socketRef.current = socket;

    socket.emit('voting:join', { roomId });
    socket.on('voting:tally', (data: { tally: Tally; totalVoters: number; comments: Comment[] }) => {
      setTally(data.tally);
      setTotalVoters(data.totalVoters);
      setComments(data.comments);
    });
    socket.on('voting:presence', (data: { count: number }) => {
      setPresence(Math.max(1, data.count));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId]);

  const castVote = (reaction: Reaction, comment?: string) => {
    if (!roomId || !userId || isCreator) return;
    setMyReaction(reaction);
    socketRef.current?.emit(
      'voting:cast',
      {
        roomId,
        voterId: userId,
        voterName: identity?.username,
        reaction,
        comment: comment ?? commentDraft,
      },
      (response: { ok: boolean; commentRejected?: boolean }) => {
        if (response?.commentRejected) {
          setCommentError("That comment wasn’t posted. Please keep feedback respectful.");
        }
      },
    );
  };

  const sendComment = () => {
    if (!myReaction || !commentDraft.trim()) return;
    setCommentError(null);
    castVote(myReaction, commentDraft.trim());
    setCommentSent(true);
    setTimeout(() => setCommentSent(false), 1500);
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading || productsLoading) return <PageLoading />;

  if (notFound || !room) {
    return <PageEmpty title="Voting room not found">This link may be invalid or the room no longer exists.</PageEmpty>;
  }

  const products = room.productIds.map((id) => allProducts.find((p) => p.id === id)).filter(Boolean) as typeof allProducts;
  const pasted = products.length <= SPOTS.length;

  return (
    <>
      {!ageConfirmed && <AgeGate onConfirm={() => setAgeConfirmed(true)} />}

      <div className="container grid items-start gap-x-16 gap-y-10 pt-2 pb-(--section-gap-s) lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="lg:sticky lg:top-[calc(var(--nav-height)+var(--space-md))]">
          {room.tryOnImage ? (
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_11rem]">
              <figure className="print mx-auto w-fit -rotate-[0.6deg]">
                <img src={room.tryOnImage} alt={`${room.creatorLabel}, AI try-on`} className="!h-auto !w-auto max-h-[74dvh]" />
              </figure>
              <ul className="flex gap-3 overflow-x-auto sm:flex-col">
                {products.map((p) => (
                  <li key={p.id} className="sheet flex w-44 shrink-0 items-center gap-3 p-1.5 sm:w-auto">
                    <img src={p.images[0]} alt="" width="48" height="64" className="h-16 w-12 shrink-0 object-cover" />
                    <span className="line-clamp-2 text-sm leading-snug">{p.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : pasted ? (
            <div className="relative mx-auto aspect-square w-full max-w-[min(100%,74dvh)]">
              {products.map((p, i) => (
                <figure key={p.id} className={cn('print absolute aspect-square', products.length === 1 ? 'inset-[6%] -rotate-1' : SPOTS[i])}>
                  <img src={p.images[0]} alt={p.name} title={p.name} width="600" height="600" />
                </figure>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {products.map((p) => (
                <figure key={p.id} className="print aspect-[3/4]">
                  <img src={p.images[0]} alt={p.name} title={p.name} width="300" height="400" />
                </figure>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <h1 className="text-[clamp(3.5rem,6.5vw,6rem)]">{room.creatorLabel}</h1>
          <p className="num mt-2 font-medium">
            {presence} watching live, {totalVoters} vote{totalVoters === 1 ? '' : 's'} in
          </p>

          {isCreator && <p className="sheet mt-5 p-4">This is your look, so you can’t vote on it. Share the link and let friends react.</p>}

          <div className="mt-6 flex flex-col gap-4">
            {REACTIONS.map(({ key, label }) => (
              <button key={key} type="button" className="verdict" aria-pressed={myReaction === key} disabled={isCreator} onClick={() => castVote(key)}>
                <span className="poster text-[clamp(3rem,4.5vw,4.25rem)]">{label}</span>
                <span className="poster num text-[clamp(3rem,4.5vw,4.25rem)]" aria-label={`${tally[key]} votes`}>{tally[key]}</span>
              </button>
            ))}
          </div>

          {!isCreator && (
            <div className="mt-8">
              <label htmlFor="comment" className="font-medium">Say why</label>
              <Textarea
                id="comment"
                value={commentDraft}
                onChange={(e) => {
                  setCommentDraft(e.target.value.slice(0, MAX_COMMENT_LENGTH));
                  setCommentError(null);
                }}
                placeholder={myReaction ? 'What do you think of this look?' : 'Pick a reaction first, then leave a comment'}
                disabled={!myReaction}
                rows={2}
                className="mt-2 resize-none"
              />
              {commentError && <p role="alert" className="mt-2 bg-paper-3 p-2 font-medium text-error">{commentError}</p>}
              <div className="mt-3 flex items-center justify-between">
                <span className="num text-sm font-medium">{commentDraft.length}/{MAX_COMMENT_LENGTH}</span>
                <Button variant="outline" onClick={sendComment} disabled={!myReaction || !commentDraft.trim()}>
                  {commentSent ? 'Sent' : 'Post comment'}
                </Button>
              </div>
            </div>
          )}

          <Button variant="secondary" size="lg" onClick={copyLink} className="mt-6 w-full">
            {copied ? 'Link copied' : 'Copy link to share'}
          </Button>

          {comments.length > 0 && (
            <section className="mt-12">
              <h2>Feedback</h2>
              <ul className="sheet mt-5 max-h-96 overflow-y-auto px-5">
                {comments.map((c) => (
                  <li key={c.voterId} className="border-b border-rule-2 py-4 last:border-b-0">
                    <p className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate font-medium">{c.voterName} said {c.reaction}</span>
                      <span className="num shrink-0 text-ink-3">{timeAgo(c.updatedAt)}</span>
                    </p>
                    <p className="mt-1 break-words">{c.comment}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
