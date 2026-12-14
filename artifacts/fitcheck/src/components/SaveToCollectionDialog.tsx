import { useStore } from '../hooks/use-store';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { Input } from './ui/input';

export function SaveToCollectionDialog({ productId, outfitId, children }: { productId?: string, outfitId?: string, children: React.ReactNode }) {
  const { state, toggleCollectionProduct, createCollection } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newColName.trim()) {
      createCollection(newColName.trim());
      setNewColName('');
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Save to collection</DialogTitle>
        </DialogHeader>

        <div className="max-h-[300px] overflow-y-auto border-b border-rule-2">
          {state.collections.map((col) => {
            const isSaved = productId ? col.productIds.includes(productId) : outfitId ? col.outfitIds.includes(outfitId) : false;
            return (
              <button
                key={col.id}
                type="button"
                aria-pressed={isSaved}
                className="flex min-h-14 w-full items-center justify-between border-t border-rule-2 px-2 py-2 text-left hover:bg-paper-4"
                onClick={() => {
                  if (productId) toggleCollectionProduct(col.id, productId);
                  // For outfits, we'd add toggleCollectionOutfit but leaving simple for now
                }}
              >
                <span>
                  <span className="block font-medium">{col.name}</span>
                  <span className="num block text-sm text-ink-3">{col.productIds.length + col.outfitIds.length} items</span>
                </span>
                {isSaved && <Check className="size-5" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {isCreating ? (
          <form onSubmit={handleCreate}>
            <label htmlFor="collection-name" className="font-medium">Collection name</label>
            <Input id="collection-name" autoFocus value={newColName} onChange={(e) => setNewColName(e.target.value)} className="mt-2" />
            <div className="mt-3 flex gap-3">
              <Button type="submit">Add</Button>
              <Button type="button" variant="ghost" onClick={() => setIsCreating(false)}>Cancel</Button>
            </div>
          </form>
        ) : (
          <Button variant="outline" onClick={() => setIsCreating(true)}>Create new collection</Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
