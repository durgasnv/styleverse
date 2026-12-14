import { useState } from 'react';
import { Link, useRoute } from 'wouter';
import { useChallenge, useProducts } from '../hooks/use-catalog';
import { useIdentity } from '../hooks/use-identity';
import { useVoteChallengeEntry } from '../hooks/use-challenge-actions';
import { useVotedEntries } from '../hooks/use-voted-entries';
import { Button } from '@/components/ui/button';
import { PageEmpty, PageError, PageLoading } from '../components/PageState';
import { challengeTiming } from '../lib/challenge-timing';
import { SubmitLookModal } from '../components/SubmitLookModal';
import { SubmissionDetailModal } from '../components/SubmissionDetailModal';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import type { ChallengeEntry } from '../data/mock-data';

export default function ChallengeDetail() {
  const [, params] = useRoute('/challenges/:id');
  const { challenge, isLoading, error, refetch } = useChallenge(params?.id);
  const { products } = useProducts();
  const identity = useIdentity();
  const voteEntry = useVoteChallengeEntry(params?.id ?? '');
  const { hasVoted, markVoted } = useVotedEntries();
  const { toast } = useToast();

  const [submitOpen, setSubmitOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  if (isLoading) return <PageLoading />;

  if (!challenge && error) return <PageError onRetry={() => refetch()} />;
  if (!challenge) {
    return (
      <PageEmpty title="Challenge not found" action={<Button asChild><Link href="/challenges">See open challenges</Link></Button>}>
        This challenge may have ended or the link is invalid.
      </PageEmpty>
    );
  }

  const timing = challengeTiming(challenge.endsAt);
  const sortedEntries = [...challenge.entries].sort((a, b) => b.voteCount - a.voteCount);
  const selectedEntry = challenge.entries.find((e) => e.id === selectedEntryId) ?? null;

  const handleVote = (entry: ChallengeEntry) => {
    if (!identity || hasVoted(entry.id)) return;
    voteEntry.mutate(
      { entryId: entry.id, voterId: identity.userId },
      {
        onSuccess: () => markVoted(entry.id),
        onError: (err) => {
          if ((err as Error).message === 'ALREADY_VOTED') {
            markVoted(entry.id);
            toast({ title: "You've already voted", description: 'One vote per person for this entry.' });
          } else {
            toast({ title: 'Could not vote', description: (err as Error).message, variant: 'destructive' });
          }
        },
      },
    );
  };

  return (
    <div className="container pt-4 pb-(--section-gap)">
      <section className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <h1 className="max-w-none text-[clamp(4rem,9.5vw,9rem)]">{challenge.title}</h1>
          <p className="lead mt-4">{challenge.description}</p>
        </div>
        <div className="sheet-fluoro rotate-1 p-6 sm:p-8">
          <p className="text-sm font-medium">Prize</p>
          <p className="mt-1 text-2xl leading-tight font-medium">{challenge.prizeText}</p>
          <dl className="num mt-6 grid grid-cols-2 gap-4 border-t border-ink pt-4">
            <div>
              <dt className="text-sm">{timing.label}</dt>
              <dd className="text-lg font-medium">{timing.text}</dd>
            </div>
            <div>
              <dt className="text-sm">Submissions</dt>
              <dd className="text-lg font-medium">{challenge.entries.length}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
        <Button size="lg" disabled={timing.ended} onClick={() => setSubmitOpen(true)}>{timing.ended ? 'Entries closed' : 'Submit look'}</Button>
        <p className="max-w-[40ch]">{timing.ended ? 'This challenge is over. Here is how everyone placed.' : 'Think your look can win? Enter one you saved in My Looks.'}</p>
        <button type="button" aria-expanded={rulesOpen} aria-controls="rules" onClick={() => setRulesOpen((v) => !v)} className="link min-h-11 font-medium">
          {rulesOpen ? 'Hide rules' : 'Rules'}
        </button>
      </div>
      {rulesOpen && <p id="rules" className="sheet mt-6 max-w-[65ch] p-6">{challenge.rules}</p>}

      <section className="pt-(--section-gap-s)">
        <h2>All submissions</h2>
        {sortedEntries.length === 0 ? (
          <p className="lead mt-6">No submissions yet. Be the first.</p>
        ) : (
          <div className="mt-10 grid gap-(--gap-columns) sm:grid-cols-2 lg:grid-cols-3">
            {sortedEntries.map((entry, index) => {
              const voted = hasVoted(entry.id);
              return (
                <article key={entry.id} className="sheet-lift flex min-w-0 cursor-pointer flex-col p-3" onClick={() => setSelectedEntryId(entry.id)}>
                  <div className="flex gap-2">
                    {entry.productIds
                      .map((pid) => products.find((p) => p.id === pid))
                      .filter((p): p is NonNullable<typeof p> => Boolean(p))
                      .slice(0, 2)
                      .map((product) => (
                        <img key={product.id} src={product.images[0]} alt={product.name} width="300" height="400" className="aspect-[3/4] min-w-0 flex-1 bg-paper-4 object-cover" />
                      ))}
                  </div>
                  <div className="flex flex-1 flex-col px-1 pt-4 pb-1">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="truncate">{entry.creatorName}</h3>
                        <p className="num text-sm text-ink-3">
                          ₹{entry.totalPrice.toLocaleString('en-IN')} outfit, sent {formatDistanceToNow(new Date(entry.submittedAt), { addSuffix: true })}
                        </p>
                      </div>
                      {index < 3 && <p className="poster text-[2.75rem]" aria-label={`Rank ${index + 1}`}>#{index + 1}</p>}
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <Button
                        variant={voted ? 'secondary' : 'outline'}
                        aria-pressed={voted}
                        disabled={timing.ended}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleVote(entry);
                        }}
                      >
                        <span className="num">{timing.ended ? 'Votes' : voted ? 'Voted' : 'Vote'}, {entry.voteCount}</span>
                      </Button>
                      <Button variant="ghost" className="underline underline-offset-4">Details</Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <SubmitLookModal challengeId={submitOpen ? challenge.id : null} onOpenChange={(open) => setSubmitOpen(open)} />
      <SubmissionDetailModal entry={selectedEntry} challengeId={challenge.id} ended={timing.ended} onOpenChange={(open) => !open && setSelectedEntryId(null)} />
    </div>
  );
}
