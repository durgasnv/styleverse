import { useState } from 'react';
import { Link } from 'wouter';
import { useChallenges, useProducts } from '../hooks/use-catalog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PageError, PageLoading } from '../components/PageState';
import { challengeTiming } from '../lib/challenge-timing';
import { SubmitLookModal } from '../components/SubmitLookModal';
import type { Challenge } from '../data/mock-data';

export default function Challenges() {
  const { challenges, isLoading, error, refetch } = useChallenges();
  const { products } = useProducts();
  const [submitChallengeId, setSubmitChallengeId] = useState<string | null>(null);

  const productImage = (productId: string) => products.find((p) => p.id === productId)?.images[0];

  if (error && challenges.length === 0) return <PageError onRetry={() => refetch()} />;

  return (
    <div className="container pt-4 pb-(--section-gap)">
      <h1 className="max-w-none text-[clamp(4rem,9vw,8rem)]">Fashion Challenges</h1>
      <p className="lead mt-3">Enter a saved look, vote for your favorites, and win prizes and FitCheck badges.</p>

      {isLoading ? (
        <PageLoading />
      ) : (
        <div className="mt-12 flex flex-col gap-10">
          {challenges.map((challenge: Challenge, index) => {
            const timing = challengeTiming(challenge.endsAt);
            const topEntries = [...challenge.entries].sort((a, b) => b.voteCount - a.voteCount).slice(0, 3);
            const extraCount = challenge.entries.length - topEntries.length;
            const pieces = [...new Set(topEntries.flatMap((entry) => entry.productIds))]
              .map((id) => ({ id, image: productImage(id) }))
              .filter((p): p is { id: string; image: string } => Boolean(p.image))
              .slice(0, 3);

            return (
              <article key={challenge.id} className="sheet-lift grid gap-x-12 gap-y-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                <div className="flex flex-col">
                  <h2 className="max-w-none text-[clamp(3.25rem,6.5vw,6rem)]">{challenge.title}</h2>
                  <p className="lead mt-3">{challenge.description}</p>
                  <dl className="num mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule-2 pt-4 sm:grid-cols-[2fr_1fr_1fr]">
                    <div className="col-span-2 sm:col-span-1">
                      <dt className="text-sm text-ink-3">Prize</dt>
                      <dd className="text-lg leading-snug font-medium">{challenge.prizeText}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-ink-3">{timing.label}</dt>
                      <dd className={cn('text-lg leading-snug font-medium', timing.endingSoon && 'text-error')}>{timing.text}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-ink-3">Entries</dt>
                      <dd className="text-lg leading-snug font-medium">{challenge.entries.length}</dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex flex-wrap gap-4 pt-8">
                    <Button variant={index === 0 ? 'default' : 'outline'} disabled={timing.ended} onClick={() => setSubmitChallengeId(challenge.id)}>{timing.ended ? 'Entries closed' : 'Submit look'}</Button>
                    <Button asChild variant="link"><Link href={`/challenges/${challenge.id}`}>View challenge</Link></Button>
                  </div>
                </div>

                <div className="relative flex min-h-64 items-center justify-center bg-paper p-4">
                  {pieces.length === 0 ? (
                    <p className="text-lg font-medium">No entries yet</p>
                  ) : (
                    pieces.map((piece, i) => (
                      <div key={piece.id} className={cn('print aspect-[3/4] min-w-0 flex-1 max-w-52', i === 0 && 'z-10 -rotate-2', i === 1 && 'translate-y-4', i > 0 && '-ml-6')}>
                        <img src={piece.image} alt="" width="300" height="400" />
                      </div>
                    ))
                  )}
                  {extraCount > 0 && <span className="num absolute right-0 bottom-0 z-20 bg-ink px-3 py-1.5 text-sm text-paper-3">{extraCount} more entries</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <SubmitLookModal challengeId={submitChallengeId} onOpenChange={(open) => !open && setSubmitChallengeId(null)} />
    </div>
  );
}
