import { useStore } from '../hooks/use-store';
import { useProducts } from '../hooks/use-catalog';
import { Link } from 'wouter';
import { MoreVertical, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function Collections() {
  const { state, createCollection, deleteCollection } = useStore();
  const { products } = useProducts();
  const [newColName, setNewColName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newColName.trim()) {
      createCollection(newColName.trim());
      setNewColName('');
    }
  };

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h1 className="page-head max-w-none">Saved collections</h1>
          <p className="lead mt-2">Organize your favorite products and outfits.</p>
        </div>
        <form onSubmit={handleCreate} className="w-full md:w-auto">
          <label htmlFor="new-collection" className="font-medium">New collection name</label>
          <div className="mt-2 flex gap-3">
            <Input id="new-collection" value={newColName} onChange={(e) => setNewColName(e.target.value)} className="min-w-0 md:w-64" />
            <Button type="submit">Create</Button>
          </div>
        </form>
      </div>

      {state.collections.length === 0 ? (
        <div className="sheet mt-10 p-6 sm:p-12">
          <h2>No collections yet</h2>
          <p className="lead mt-3">Create one above to start saving items.</p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-(--gap-columns) md:grid-cols-3 lg:grid-cols-4">
          {state.collections.map((col) => {
            const saved = col.productIds
              .map((id) => products.find((p) => p.id === id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p));

            return (
              <div key={col.id} className="sheet-lift relative min-w-0 p-2">
                <Link href={`/collections/${col.id}`} className="group block no-underline">
                  <div className="grid aspect-square grid-cols-2 grid-rows-2 gap-1 bg-paper-4">
                    {saved.slice(0, 4).map((p) => (
                      <img
                        key={p.id}
                        src={p.images[0]}
                        alt=""
                        width="300"
                        height="300"
                        loading="lazy"
                        className={cn('h-full min-h-0 w-full min-w-0 object-cover', saved.length === 1 && 'col-span-2 row-span-2', saved.length === 2 && 'row-span-2')}
                      />
                    ))}
                    {saved.length === 0 && <span className="col-span-2 row-span-2 grid place-content-center text-ink-3">Empty</span>}
                  </div>
                  <div className="px-1 pt-3 pr-10 pb-2">
                    <h3 className="truncate group-hover:underline">{col.name}</h3>
                    <p className="num text-sm text-ink-3">{col.productIds.length + col.outfitIds.length} items</p>
                  </div>
                </Link>
                <div className="absolute right-1 bottom-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`Options for ${col.name}`}>
                        <MoreVertical aria-hidden="true" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem className="min-h-10 text-base text-error" onClick={() => deleteCollection(col.id)}>
                        <Trash2 aria-hidden="true" /> Delete collection
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
