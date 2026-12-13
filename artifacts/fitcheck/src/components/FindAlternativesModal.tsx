import { useMemo } from 'react';
import { Link } from 'wouter';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Star } from 'lucide-react';
import { findAlternatives } from '../lib/find-alternatives';
import type { Product } from '../data/mock-data';

export function FindAlternativesModal({
  priciest,
  allProducts,
  currentOutfitIds,
  onSwap,
  onOpenChange,
}: {
  priciest: Product | null;
  allProducts: Product[];
  currentOutfitIds: string[];
  onSwap: (originalId: string, replacement: Product) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const alternatives = useMemo(
    () => (priciest ? findAlternatives(priciest, allProducts, currentOutfitIds) : []),
    [priciest, allProducts, currentOutfitIds],
  );

  if (!priciest) return null;

  return (
    <Dialog open={priciest !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Better alternatives to {priciest.name}</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-4 border-y border-rule-2 py-3">
          <img src={priciest.images[0]} alt="" width="56" height="75" className="aspect-[3/4] w-14 shrink-0 object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{priciest.name}</p>
            <p className="text-sm text-ink-3">{priciest.brand}</p>
          </div>
          <p className="num shrink-0 text-lg font-medium">₹{priciest.price.toLocaleString('en-IN')}</p>
        </div>

        {alternatives.length === 0 ? (
          <p className="py-4">No cheaper alternatives found in {priciest.subcategory} right now.</p>
        ) : (
          <div className="grid max-h-[28rem] grid-cols-2 gap-x-4 gap-y-6 overflow-y-auto p-1 sm:grid-cols-3">
            {alternatives.map((alt) => (
              <div key={alt.id} className="flex min-w-0 flex-col">
                <Link href={`/product/${alt.id}`} className="no-underline hover:underline">
                  <img src={alt.images[0]} alt="" width="200" height="200" className="aspect-square w-full bg-paper-4 object-cover" />
                  <p className="mt-2 truncate font-medium">{alt.name}</p>
                </Link>
                <p className="truncate text-sm text-ink-3">{alt.brand}</p>
                <div className="num mt-1 flex items-center justify-between">
                  <span className="font-medium">₹{alt.price.toLocaleString('en-IN')}</span>
                  <span className="flex items-center gap-1 text-sm text-ink-3">
                    <Star className="size-3 fill-current" aria-hidden="true" /> {alt.rating}
                  </span>
                </div>
                <Button variant="outline" size="sm" className="mt-2" aria-label={`Swap in ${alt.name}`} onClick={() => onSwap(priciest.id, alt)}>
                  Swap in
                </Button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
