import { useLocation } from 'wouter';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useProducts } from '../hooks/use-catalog';
import { useIdentity } from '../hooks/use-identity';
import { useStore } from '../hooks/use-store';
import { useVoteChallengeEntry } from '../hooks/use-challenge-actions';
import { useVotedEntries } from '../hooks/use-voted-entries';
import { createVotingRoom } from '../lib/voting-api';
import { useToast } from '@/hooks/use-toast';
import type { ChallengeEntry } from '../data/mock-data';

export function SubmissionDetailModal({
  entry,
  challengeId,
  ended,
  onOpenChange,
}: {
  entry: ChallengeEntry | null;
  challengeId: string;
  ended: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { products } = useProducts();
  const identity = useIdentity();
  const { state, toggleWishlist } = useStore();
  const voteEntry = useVoteChallengeEntry(challengeId);
  const { hasVoted, markVoted } = useVotedEntries();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  if (!entry) return null;

  const items = entry.productIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const voted = hasVoted(entry.id);

  const handleVote = () => {
    if (!identity || voted) return;
    voteEntry.mutate(
      { entryId: entry.id, voterId: identity.userId },
      {
        onSuccess: () => markVoted(entry.id),
        onError: (err) => {
          if ((err as Error).message === 'ALREADY_VOTED') {
            markVoted(entry.id);
          } else {
            toast({ title: 'Could not vote', description: (err as Error).message, variant: 'destructive' });
          }
        },
      },
    );
  };

  const handleSave = () => {
    entry.productIds.filter((id) => !state.wishlist.includes(id)).forEach(toggleWishlist);
    toast({ title: 'Saved to wishlist' });
  };

  const handleShare = async () => {
    if (!identity) return;
    try {
      const room = await createVotingRoom({
        productIds: entry.productIds,
        creatorLabel: `${entry.creatorName}'s entry`,
        creatorVoterId: identity.userId,
      });
      setLocation(`/vote/${room.id}`);
    } catch (err) {
      toast({ title: 'Could not share', description: (err as Error).message, variant: 'destructive' });
    }
  };

  return (
    <Dialog open={entry !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-0 p-0 sm:grid-cols-2">
        <div className="flex items-center justify-center gap-3 bg-paper p-5">
          {items.slice(0, 2).map((item) => (
            <div key={item.id} className="print aspect-[3/4] max-h-72 min-w-0 flex-1 sm:max-h-none">
              <img src={item.images[0]} alt={item.name} width="300" height="400" />
            </div>
          ))}
        </div>

        <div className="flex min-w-0 flex-col p-6">
          <DialogTitle className="truncate">{entry.creatorName}</DialogTitle>
          <p className="num text-sm text-ink-3">
            Submitted {format(new Date(entry.submittedAt), 'MMM d, yyyy')}, {entry.voteCount} votes
          </p>

          <ul className="mt-4 max-h-64 flex-1 overflow-y-auto">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 border-t border-rule-2 py-2">
                <img src={item.images[0]} alt="" width="44" height="59" className="aspect-[3/4] w-11 object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{item.name}</p>
                  <p className="truncate text-sm text-ink-3">{item.brand}</p>
                </div>
                <p className="num">₹{item.price.toLocaleString('en-IN')}</p>
              </li>
            ))}
          </ul>

          <p className="num flex items-baseline justify-between border-t border-ink py-4 text-lg font-medium">
            <span>Total outfit cost</span>
            <span>₹{entry.totalPrice.toLocaleString('en-IN')}</span>
          </p>

          <div className="mt-auto grid grid-cols-3 gap-2">
            <Button className="px-2" disabled={voted || ended} onClick={handleVote}>{voted ? 'Voted' : ended ? 'Ended' : 'Vote'}</Button>
            <Button variant="outline" className="px-2" onClick={handleSave}>Save</Button>
            <Button variant="outline" className="px-2" onClick={handleShare}>Share</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
