import { Link } from 'wouter';
import { Product } from '../data/mock-data';
import { Heart, Star } from 'lucide-react';
import { useStore } from '../hooks/use-store';
import { cn } from '@/lib/utils';

export function ProductCard({ product, lead = false }: { product: Product; lead?: boolean }) {
  const { state, toggleWishlist } = useStore();
  const isWishlisted = state.wishlist.includes(product.id);

  return (
    <div className="sheet relative flex h-full min-w-0 flex-col p-2" data-testid={`card-product-${product.id}`}>
      <Link href={`/product/${product.id}`} className="group flex flex-1 flex-col no-underline">
        <div className={cn('relative aspect-[3/4] w-full bg-paper-4', lead && 'lg:aspect-auto lg:flex-1')}>
          <img
            src={product.images[0]}
            alt={product.name}
            width="600"
            height="800"
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
        </div>
        <div className={cn('flex flex-col px-1 pt-3 pb-1', !lead && 'flex-1')}>
          <p className="truncate text-base leading-snug font-medium group-hover:underline" title={product.name}>{product.name}</p>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-sm text-ink-3">
            <span className="truncate">{product.brand}</span>
            <span className="num flex shrink-0 items-center gap-1" title={`${product.reviewCount} ratings`}>
              <Star className="size-3 fill-current" aria-hidden="true" /> {product.rating}
            </span>
          </div>
          <div className="num mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-lg leading-tight font-medium">₹{product.price}</span>
            {product.discountPercent > 0 && (
              <>
                <s className="text-sm text-ink-3">₹{product.mrp}</s>
                <span className="text-sm">{product.discountPercent}% off</span>
              </>
            )}
          </div>
        </div>
      </Link>
      <button
        type="button"
        className="absolute top-2 right-2 grid size-11 place-content-center bg-paper-3 hover:bg-accent"
        onClick={() => toggleWishlist(product.id)}
        aria-pressed={isWishlisted}
        aria-label={`${isWishlisted ? 'Remove from' : 'Add to'} wishlist: ${product.name}`}
        data-testid={`btn-wishlist-${product.id}`}
      >
        <Heart className={cn('size-5', isWishlisted && 'fill-current')} aria-hidden="true" />
      </button>
    </div>
  );
}
