import { Link } from 'wouter';
import type { Product } from '../data/mock-data';
import { useProducts } from '../hooks/use-catalog';
import { useStore } from '../hooks/use-store';
import { ProductCard } from '../components/ProductCard';
import { Button } from '@/components/ui/button';
import { PageEmpty, PageLoading } from '../components/PageState';

export default function Wishlist() {
  const { state } = useStore();
  const { products, isLoading } = useProducts();

  if (isLoading) return <PageLoading />;

  const saved = state.wishlist.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));

  if (saved.length === 0) {
    return (
      <PageEmpty title="Nothing hearted yet" action={<Button asChild><Link href="/search">Browse the catalog</Link></Button>}>
        Tap the heart on anything you like and it lands here.
      </PageEmpty>
    );
  }

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <h1 className="page-head max-w-none">Wishlist</h1>
      <p className="num mt-1 font-medium">{saved.length} {saved.length === 1 ? 'item' : 'items'}</p>
      <div className="mt-8 grid grid-cols-2 gap-(--gap-columns) md:grid-cols-3 lg:grid-cols-4">
        {saved.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
