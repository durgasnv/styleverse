import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useIdentity } from '../hooks/use-identity';
import { useLooks } from '../hooks/use-looks';
import { useProducts } from '../hooks/use-catalog';
import { useSubmitChallengeEntry } from '../hooks/use-challenge-actions';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export function SubmitLookModal({
  challengeId,
  onOpenChange,
}: {
  challengeId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const identity = useIdentity();
  const { looks, isLoading: looksLoading } = useLooks(identity?.userId);
  const { products } = useProducts();
  const submitEntry = useSubmitChallengeEntry(challengeId ?? '');
  const { toast } = useToast();
  const [selectedLookId, setSelectedLookId] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!challengeId || !identity || !selectedLookId) return;
    const look = looks.find((l) => l.id === selectedLookId);
    if (!look) return;

    submitEntry.mutate(
      { productIds: look.productIds, creatorName: identity.username, creatorId: identity.userId },
      {
        onSuccess: () => {
          toast({ title: 'Look submitted', description: `${look.name} is now in the running.` });
          setSelectedLookId(null);
          onOpenChange(false);
        },
        onError: (err) => {
          toast({ title: 'Could not submit look', description: (err as Error).message, variant: 'destructive' });
        },
      },
    );
  };

  return (
    <Dialog open={challengeId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Submit a look</DialogTitle>
        </DialogHeader>

        {looksLoading ? (
          <div className="flex justify-center py-10">
            <Spinner className="size-6" />
          </div>
        ) : looks.length === 0 ? (
          <p className="py-2">You don’t have any saved looks yet. Head to the Style Canvas to design one first.</p>
        ) : (
          <div className="grid max-h-80 grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3">
            {looks.map((look) => (
              <button
                key={look.id}
                type="button"
                aria-pressed={selectedLookId === look.id}
                onClick={() => setSelectedLookId(look.id)}
                className={cn('min-w-0 border border-rule-2 p-2 text-left hover:border-ink', selectedLookId === look.id && 'border-ink bg-accent text-accent-ink')}
              >
                <span className="flex gap-1">
                  {look.productIds
                    .map((pid) => products.find((p) => p.id === pid))
                    .filter((p): p is NonNullable<typeof p> => Boolean(p))
                    .slice(0, 2)
                    .map((product) => (
                      <img key={product.id} src={product.images[0]} alt="" width="80" height="80" className="aspect-square min-w-0 flex-1 bg-paper-4 object-cover" />
                    ))}
                </span>
                <span className="mt-2 block truncate text-[0.9375rem] font-medium">{look.name}</span>
              </button>
            ))}
          </div>
        )}

        <Button className="w-full" disabled={!selectedLookId || submitEntry.isPending} onClick={handleSubmit}>
          {submitEntry.isPending ? 'Submitting…' : 'Submit this look'}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
