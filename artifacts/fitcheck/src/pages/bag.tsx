import { useStore } from '../hooks/use-store';
import { useProducts } from '../hooks/use-catalog';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { X, Plus, Minus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { PageEmpty, PageLoading } from '../components/PageState';

export default function Bag() {
  const { state, updateBagItem, removeBagItem, toggleWishlist } = useStore();
  const { products, isLoading } = useProducts();
  const [, setLocation] = useLocation();
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);

  // Hydrate bag items with product details
  const bagItems = state.bag.map(item => {
    const product = products.find(p => p.id === item.productId);
    return { ...item, product };
  }).filter(item => item.product !== undefined) as (typeof state.bag[0] & { product: typeof products[0] })[];

  const handleApplyPromo = () => {
    if (promoCode.toUpperCase() === 'FITCHECK') {
      setAppliedPromo(promoCode.toUpperCase());
    } else {
      alert("That promo code isn’t valid. Try FITCHECK.");
    }
  };

  if (isLoading) return <PageLoading />;

  if (bagItems.length === 0) {
    return (
      <PageEmpty title="Hey, it feels so light!" action={<Button asChild size="lg"><Link href="/search">Add items</Link></Button>}>
        There is nothing in your bag. Let’s add some items.
      </PageEmpty>
    );
  }

  const totalMRP = bagItems.reduce((acc, item) => acc + (item.product.mrp * item.qty), 0);
  const totalDiscount = bagItems.reduce((acc, item) => acc + ((item.product.mrp - item.product.price) * item.qty), 0);
  const extraDiscount = appliedPromo ? 500 : 0;
  const deliveryFee = totalMRP - totalDiscount > 999 ? 0 : 99;
  const finalTotal = totalMRP - totalDiscount - extraDiscount + deliveryFee;
  const itemCount = bagItems.reduce((a, b) => a + b.qty, 0);

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <h1 className="page-head max-w-none">Your bag</h1>
      <div className="mt-6 grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="num font-medium">
              {deliveryFee === 0 ? 'Free delivery on this order.' : `Delivery is ₹${deliveryFee}. It’s free above ₹999.`}
            </p>
            <Button variant="outline" size="sm">Enter pincode</Button>
          </div>

          <ul className="sheet mt-4 px-4 sm:px-6">
            {bagItems.map((item) => (
              <li key={item.id} className="relative flex gap-4 border-b border-rule-2 py-5 last:border-b-0 sm:gap-6">
                <Link href={`/product/${item.productId}`} className="shrink-0">
                  <img src={item.product.images[0]} alt={item.product.name} width="112" height="149" className="aspect-[3/4] w-24 object-cover sm:w-28" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="pr-10">
                    <p className="truncate text-lg leading-snug font-medium">{item.product.name}</p>
                    <p className="text-sm text-ink-3">{item.product.brand}, size {item.size}</p>
                  </div>
                  <div className="mt-3 flex w-fit items-center border border-ink">
                    <button type="button" aria-label={`One fewer ${item.product.name}`} className="grid size-10 place-content-center hover:bg-paper-4" onClick={() => updateBagItem(item.id, item.qty - 1)}>
                      <Minus className="size-4" aria-hidden="true" />
                    </button>
                    <span className="num w-8 text-center font-medium">{item.qty}</span>
                    <button type="button" aria-label={`One more ${item.product.name}`} className="grid size-10 place-content-center hover:bg-paper-4" onClick={() => updateBagItem(item.id, item.qty + 1)}>
                      <Plus className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="num mt-auto flex flex-wrap items-baseline gap-x-2 pt-3">
                    <span className="text-lg font-medium">₹{item.product.price * item.qty}</span>
                    {item.product.discountPercent > 0 && (
                      <>
                        <s className="text-sm text-ink-3">₹{item.product.mrp * item.qty}</s>
                        <span className="text-sm">{item.product.discountPercent}% off</span>
                      </>
                    )}
                  </p>
                  <p className="text-sm text-ink-3">14 days return available</p>
                </div>
                <button type="button" aria-label={`Remove ${item.product.name}`} onClick={() => removeBagItem(item.id)} className="absolute top-3 -right-2 grid size-10 place-content-center hover:bg-paper-4">
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>

          <Button variant="outline" className="mt-5" onClick={() => setLocation('/search')}>Add more items</Button>
        </div>

        <aside className="sheet-lift min-w-0 p-5 sm:p-8 lg:sticky lg:top-[calc(var(--nav-height)+var(--space-md))]">
          {!appliedPromo ? (
            <div>
              <label htmlFor="promo" className="font-medium">Promo code</label>
              <div className="mt-2 flex gap-2">
                <Input id="promo" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} autoComplete="off" className="min-w-0" />
                <Button variant="outline" onClick={handleApplyPromo}>Apply</Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between border border-ink px-4 py-1">
              <span className="font-medium">{appliedPromo} applied</span>
              <button type="button" onClick={() => setAppliedPromo(null)} className="link min-h-10 text-sm">Remove</button>
            </div>
          )}

          <h2 className="mt-8 text-3xl">Price details</h2>
          <dl className="num mt-3 space-y-2">
            <div className="flex justify-between gap-4"><dt>Total MRP, {itemCount} {itemCount === 1 ? 'item' : 'items'}</dt><dd>₹{totalMRP}</dd></div>
            <div className="flex justify-between gap-4"><dt>Discount on MRP</dt><dd>-₹{totalDiscount}</dd></div>
            {appliedPromo && <div className="flex justify-between gap-4"><dt>Coupon discount</dt><dd>-₹{extraDiscount}</dd></div>}
            <div className="flex justify-between gap-4"><dt>Platform fee</dt><dd>Free</dd></div>
            <div className="flex justify-between gap-4"><dt>Shipping fee</dt><dd>{deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}</dd></div>
            <div className="flex items-baseline justify-between gap-4 border-t border-ink pt-3 text-xl font-medium"><dt>Total amount</dt><dd>₹{finalTotal}</dd></div>
          </dl>
          <Button size="lg" className="mt-6 w-full" onClick={() => setLocation('/checkout')}>Place order</Button>
        </aside>
      </div>
    </div>
  );
}
