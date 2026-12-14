import { useProducts } from '../hooks/use-catalog';
import { useLooks, useDeleteLook } from '../hooks/use-looks';
import { useIdentity } from '../hooks/use-identity';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { useState } from 'react';
import { createVotingRoom } from '../lib/voting-api';
import type { Look } from '../lib/looks-api';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { PageError, PageLoading } from '../components/PageState';

export default function MyLooks() {
  const identity = useIdentity();
  const { looks, isLoading, error, refetch } = useLooks(identity?.userId);
  const deleteLook = useDeleteLook(identity?.userId);
  const { products: allProducts } = useProducts();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [sharingLookId, setSharingLookId] = useState<string | null>(null);

  const handleShareForVoting = async (look: Look) => {
    if (!identity) return;
    setSharingLookId(look.id);
    try {
      const room = await createVotingRoom({
        productIds: look.productIds,
        outfitId: look.id,
        creatorLabel: look.name,
        creatorVoterId: identity.userId,
      });
      setLocation(`/vote/${room.id}`);
    } catch (err) {
      toast({ title: 'Could not create voting room', description: (err as Error).message, variant: 'destructive' });
    } finally {
      setSharingLookId(null);
    }
  };

  if (error && looks.length === 0) return <PageError onRetry={() => refetch()} />;

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="page-head max-w-none">My Looks</h1>
          <p className="lead mt-2">Outfits you’ve designed in the Style Canvas.</p>
        </div>
        <Button onClick={() => setLocation('/canvas')}>New design</Button>
      </div>

      {isLoading ? (
        <PageLoading />
      ) : looks.length === 0 ? (
        <div className="sheet-lift mt-10 p-6 sm:p-12">
          <h2>No looks designed yet</h2>
          <p className="lead mt-3">Head over to the canvas to start mixing and matching items.</p>
          <Button variant="outline" onClick={() => setLocation('/canvas')} className="mt-7">Go to Canvas</Button>
        </div>
      ) : (
        <div className="mt-10 grid gap-(--gap-columns) sm:grid-cols-2 lg:grid-cols-3">
          {looks.map((look) => {
            const products = look.productIds.map((id) => allProducts.find((p) => p.id === id)).filter(Boolean) as typeof allProducts;

            return (
              <article key={look.id} className="sheet-lift flex min-w-0 flex-col p-3">
                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-paper px-6">
                  {products.slice(0, 3).map((p, i) => (
                    <div key={i} className={cn('print relative aspect-[3/4] w-[40%] max-w-40 shrink-0', i === 0 && 'z-10 -rotate-2', i === 1 && 'translate-y-3', i === 2 && 'rotate-1', i > 0 && '-ml-6')}>
                      <img src={p.images[0]} alt={p.name} width="240" height="320" />
                    </div>
                  ))}
                  {products.length > 3 && <span className="num absolute right-0 bottom-0 z-20 bg-ink px-3 py-1 text-sm text-paper-3">{products.length - 3} more</span>}
                </div>

                <div className="flex flex-1 flex-col px-1 pt-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate">{look.name}</h3>
                      <p className="num text-sm text-ink-3">{format(new Date(look.createdAt), 'MMM d, yyyy')}</p>
                    </div>
                    <button type="button" aria-label={`Delete ${look.name}`} onClick={() => deleteLook.mutate(look.id)} className="grid size-10 shrink-0 place-content-center hover:bg-paper-4">
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 pb-1">
                    <Button variant="outline" size="sm" className="px-1" onClick={() => setLocation(`/companion?lookId=${look.id}`)}>AI score</Button>
                    <Button variant="outline" size="sm" className="px-1" disabled={sharingLookId === look.id} onClick={() => handleShareForVoting(look)}>
                      {sharingLookId === look.id ? 'Opening…' : 'Vote'}
                    </Button>
                    <Button variant="outline" size="sm" className="px-1">Submit</Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
