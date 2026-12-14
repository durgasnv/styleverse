import { Link, useRoute } from 'wouter';
import type { Product } from '../data/mock-data';
import { useProducts } from '../hooks/use-catalog';
import { useStore } from '../hooks/use-store';
import { ProductCard } from '../components/ProductCard';
import { Button } from '@/components/ui/button';
import { PageEmpty, PageLoading } from '../components/PageState';

export default function CollectionDetail() {
  const [, params] = useRoute('/collections/:id');
  const { state, toggleCollectionProduct } = useStore();
  const { products, isLoading } = useProducts();
  const collection = state.collections.find((c) => c.id === params?.id);

  if (isLoading) return <PageLoading />;

  if (!collection) {
    return (
      <PageEmpty title="Collection not found" action={<Button asChild><Link href="/collections">See all collections</Link></Button>}>
        It may have been deleted, or saved on another device.
      </PageEmpty>
    );
  }

  const saved = collection.productIds.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));

  if (saved.length === 0) {
    return (
      <PageEmpty title={collection.name} action={<Button asChild><Link href="/search">Browse the catalog</Link></Button>}>
        This collection is empty. Open a product and press Save to add it.
      </PageEmpty>
    );
  }

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <h1 className="page-head max-w-none">{collection.name}</h1>
      <p className="num mt-1 font-medium">{saved.length} {saved.length === 1 ? 'item' : 'items'}</p>
      <div className="mt-8 grid grid-cols-2 gap-(--gap-columns) md:grid-cols-3 lg:grid-cols-4">
        {saved.map((product) => (
          <div key={product.id} className="flex min-w-0 flex-col gap-3">
            <div className="flex-1"><ProductCard product={product} /></div>
            <Button variant="outline" size="sm" aria-label={`Remove ${product.name} from ${collection.name}`} onClick={() => toggleCollectionProduct(collection.id, product.id)}>
              Remove
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
