import { useEffect, useState } from 'react';
import { useRoute, Link, useLocation } from 'wouter';
import { useProducts } from '../hooks/use-catalog';
import { useStore } from '../hooks/use-store';
import { Button } from '@/components/ui/button';
import { Star, Heart, Truck, Undo2, BadgePercent } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { SaveToCollectionDialog } from '../components/SaveToCollectionDialog';
import { Input } from '@/components/ui/input';
import { PageEmpty, PageLoading } from '../components/PageState';

export default function ProductDetail() {
  const [, params] = useRoute('/product/:id');
  const [, setLocation] = useLocation();
  const { state, addToBag, toggleWishlist } = useStore();
  const { toast } = useToast();
  const { products, isLoading } = useProducts();

  const product = products.find(p => p.id === params?.id);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [sizeError, setSizeError] = useState(false);

  // Scroll to top on load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [params?.id]);

  if (isLoading) return <PageLoading />;

  if (!product) {
    return (
      <PageEmpty title="Product not found" action={<Button asChild><Link href="/">Continue shopping</Link></Button>}>
        This product doesn’t exist or has been removed.
      </PageEmpty>
    );
  }

  const isWishlisted = state.wishlist.includes(product.id);

  const handleAddToBag = () => {
    if (!selectedSize) {
      setSizeError(true);
      // Scroll to sizes if needed
      return;
    }
    
    addToBag(product.id, selectedSize, 1);
    toast({
      title: "Added to bag",
      description: `${product.name} (size ${selectedSize}) was added to your bag.`,
      duration: 3000,
      action: <Button variant="outline" size="sm" onClick={() => setLocation('/bag')}>View bag</Button>
    });
  };

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    setSizeError(false);
  };

  return (
    <div className="container pb-(--section-gap-s)">
      <nav aria-label="Breadcrumb" className="mb-5 hidden gap-2 text-sm md:flex">
        <Link href="/" className="link">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/search?c=${product.category}`} className="link">{product.category}</Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium">{product.brand}</span>
      </nav>

      <div className="grid items-start gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 gap-4 lg:sticky lg:top-[calc(var(--nav-height)+var(--space-md))]">
          {product.images.length > 1 && (
            <div className="hidden w-20 shrink-0 flex-col gap-3 lg:flex">
              {product.images.map((img, i) => (
                <img key={i} src={img} alt="" width="80" height="107" className="sheet aspect-[3/4] w-full object-cover p-1" />
              ))}
            </div>
          )}
          <figure className="print min-w-0 flex-1">
            <img src={product.images[0]} alt={product.name} width="900" height="1000" fetchPriority="high" className="!h-auto aspect-square lg:aspect-[9/10] lg:max-h-[78dvh]" />
          </figure>
        </div>

        <div className="sheet-lift min-w-0 p-5 sm:p-8">
          <h1 className="max-w-none text-[clamp(2.75rem,4.5vw,4.25rem)]">{product.name}</h1>
          <p className="num mt-2 flex flex-wrap items-center gap-x-4 text-ink-3">
            <span>{product.brand}</span>
            <span className="flex items-center gap-1">
              <Star className="size-3.5 fill-current" aria-hidden="true" /> {product.rating} from {product.reviewCount} ratings
            </span>
          </p>

          <p className="num mt-5 flex flex-wrap items-baseline gap-x-3">
            <span className="text-3xl font-medium">₹{product.price}</span>
            {product.discountPercent > 0 && (
              <>
                <s className="text-lg text-ink-3">MRP ₹{product.mrp}</s>
                <span className="text-lg font-medium">{product.discountPercent}% off</span>
              </>
            )}
          </p>
          <p className="mt-1 text-sm text-ink-3">Inclusive of all taxes</p>

          <div className="mt-7" role="group" aria-labelledby="size-label">
            <div className="mb-3 flex items-center justify-between">
              <span id="size-label" className="text-lg font-medium">Select size</span>
              <button type="button" className="link min-h-10 text-[0.9375rem]">Size chart</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size.label}
                  type="button"
                  disabled={!size.inStock}
                  aria-pressed={selectedSize === size.label}
                  onClick={() => handleSizeSelect(size.label)}
                  className="chip num min-h-12 min-w-12 text-base"
                >
                  {size.label}
                </button>
              ))}
            </div>
            {sizeError && <p role="alert" className="mt-2 font-medium text-error">Please select a size</p>}
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-[3fr_2fr]">
            <Button size="lg" onClick={handleAddToBag} data-testid="btn-add-to-bag">Add to bag</Button>
            <Button size="lg" variant="outline" aria-pressed={isWishlisted} onClick={() => toggleWishlist(product.id)}>
              <Heart className={cn(isWishlisted && 'fill-current')} aria-hidden="true" /> Wishlist
            </Button>
          </div>

          <div className="mt-7 border-t border-rule-2 pt-5">
            <p className="font-medium">Build an outfit with it, or save it for later.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Button variant="secondary" size="sm" onClick={() => setLocation(`/canvas?add=${product.id}&tryon=1`)}>Try it on</Button>
              <Button variant="outline" size="sm" onClick={() => setLocation(`/canvas?add=${product.id}`)}>Open in Canvas</Button>
              <SaveToCollectionDialog productId={product.id}>
                <Button variant="outline" size="sm">Save</Button>
              </SaveToCollectionDialog>
            </div>
          </div>

          <div className="mt-7 border-t border-rule-2 pt-5">
            <h2 className="text-3xl">Delivery options</h2>
            <label htmlFor="pincode" className="mt-3 block text-sm">Pincode</label>
            <div className="mt-1 flex max-w-sm gap-2">
              <Input id="pincode" type="text" inputMode="numeric" autoComplete="postal-code" className="num min-w-0" />
              <Button variant="outline">Check</Button>
            </div>
            <ul className="mt-4 space-y-1.5">
              <li className="flex items-center gap-2"><Truck className="size-4 shrink-0" aria-hidden="true" /> {product.deliveryEstimate}</li>
              <li className="flex items-center gap-2"><Undo2 className="size-4 shrink-0" aria-hidden="true" /> 14 days return and exchange</li>
              <li className="flex items-center gap-2"><BadgePercent className="size-4 shrink-0" aria-hidden="true" /> Pay on delivery available</li>
            </ul>
          </div>

          <div className="mt-7 border-t border-rule-2 pt-5">
            <h2 className="text-3xl">Product details</h2>
            <p className="mt-2">{product.description}</p>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm text-ink-3">Occasion</dt>
                <dd className="font-medium capitalize">{product.occasionTags.join(', ')}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-3">Category</dt>
                <dd className="font-medium">{product.subcategory}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
