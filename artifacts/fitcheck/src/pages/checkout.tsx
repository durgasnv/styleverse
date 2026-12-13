import { useStore } from '../hooks/use-store';
import { useProducts } from '../hooks/use-catalog';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState, useEffect } from 'react';
import { PageEmpty, PageLoading } from '../components/PageState';

export default function Checkout() {
  const { state, clearBag } = useStore();
  const { products, isLoading } = useProducts();
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<1 | 2>(1);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderId, setOrderId] = useState('');

  const bagItems = state.bag.map(item => {
    const product = products.find(p => p.id === item.productId);
    return { ...item, product };
  }).filter(item => item.product !== undefined) as (typeof state.bag[0] & { product: typeof products[0] })[];

  // Redirect out of an empty-bag checkout as an effect, not as a render side effect.
  useEffect(() => {
    if (!isLoading && !orderComplete && bagItems.length === 0) {
      setLocation('/bag');
    }
  }, [isLoading, orderComplete, bagItems.length, setLocation]);

  if (isLoading) return <PageLoading />;

  if (orderComplete) {
    return (
      <PageEmpty
        title="Order confirmed"
        action={
          <>
            <Button onClick={() => setLocation('/my-looks')}>View My Looks</Button>
            <Button variant="outline" onClick={() => setLocation('/')}>Home</Button>
          </>
        }
      >
        Your order has been placed. The order ID is <span className="num font-medium">{orderId}</span>.
      </PageEmpty>
    );
  }

  if (bagItems.length === 0) {
    return null;
  }

  const totalMRP = bagItems.reduce((acc, item) => acc + (item.product.mrp * item.qty), 0);
  const totalDiscount = bagItems.reduce((acc, item) => acc + ((item.product.mrp - item.product.price) * item.qty), 0);
  const finalTotal = totalMRP - totalDiscount;

  const handlePlaceOrder = () => {
    const newOrderId = `ORD${Math.floor(Math.random() * 100000000).toString().padStart(8, '0')}`;
    setOrderId(newOrderId);
    clearBag();
    setOrderComplete(true);
    window.scrollTo(0, 0);
  };

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <h1 className="page-head max-w-none">Checkout</h1>
      <div className="mt-6 grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="sheet-lift min-w-0 px-5 sm:px-8">
          <section className="py-7">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl">1. Delivery address</h2>
              {step === 2 && <Button variant="link" size="sm" className="px-0" onClick={() => setStep(1)}>Change</Button>}
            </div>

            {step === 1 ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="first">First name</Label><Input id="first" required autoComplete="given-name" defaultValue="Rahul" className="mt-2" /></div>
                <div><Label htmlFor="last">Last name</Label><Input id="last" required autoComplete="family-name" defaultValue="Sharma" className="mt-2" /></div>
                <div className="sm:col-span-2"><Label htmlFor="address">Address</Label><Input id="address" required autoComplete="street-address" defaultValue="123, Tech Park, Block C" className="mt-2" /></div>
                <div><Label htmlFor="city">City</Label><Input id="city" required autoComplete="address-level2" defaultValue="Bangalore" className="mt-2" /></div>
                <div><Label htmlFor="pin">Pincode</Label><Input id="pin" required inputMode="numeric" autoComplete="postal-code" defaultValue="560001" className="num mt-2" /></div>
                <Button size="lg" onClick={() => setStep(2)} className="mt-2 sm:col-span-2">Deliver here</Button>
              </div>
            ) : (
              <p className="mt-3">
                <span className="font-medium">Rahul Sharma</span>
                <br />
                123, Tech Park, Block C, Bangalore 560001
              </p>
            )}
          </section>

          <section className="border-t border-ink py-7">
            <h2 className="text-3xl">2. Payment method</h2>
            {step === 2 && (
              <>
                <div className="mt-5 flex flex-wrap gap-2">
                  {[
                    { key: 'upi', label: 'UPI' },
                    { key: 'card', label: 'Credit or debit card' },
                    { key: 'cod', label: 'Cash on delivery' },
                  ].map((m) => (
                    <button key={m.key} type="button" className="chip min-h-11 text-base" aria-pressed={paymentMethod === m.key} onClick={() => setPaymentMethod(m.key)}>
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="mt-6 max-w-md">
                  {paymentMethod === 'upi' && (
                    <>
                      <Label htmlFor="upi">UPI ID</Label>
                      <Input id="upi" placeholder="username@upi" autoComplete="off" className="mt-2" />
                    </>
                  )}
                  {paymentMethod === 'card' && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2"><Label htmlFor="card">Card number</Label><Input id="card" inputMode="numeric" autoComplete="cc-number" className="num mt-2" /></div>
                      <div><Label htmlFor="exp">Expiry</Label><Input id="exp" placeholder="MM/YY" autoComplete="cc-exp" className="num mt-2" /></div>
                      <div><Label htmlFor="cvv">CVV</Label><Input id="cvv" type="password" inputMode="numeric" autoComplete="cc-csc" className="num mt-2" /></div>
                    </div>
                  )}
                  {paymentMethod === 'cod' && <p className="num">Please keep ₹{finalTotal} ready in cash or UPI when the delivery executive arrives.</p>}
                  <Button size="lg" onClick={handlePlaceOrder} className="num mt-6 w-full">
                    {paymentMethod === 'cod' ? 'Place order' : `Pay ₹${finalTotal}`}
                  </Button>
                </div>
              </>
            )}
          </section>
        </div>

        <aside className="sheet min-w-0 p-5 sm:p-8">
          <h2 className="text-3xl">Order summary</h2>
          <ul className="mt-3 max-h-[40dvh] overflow-y-auto">
            {bagItems.map((item) => (
              <li key={item.id} className="flex gap-4 border-b border-rule-2 py-3">
                <img src={item.product.images[0]} alt="" width="48" height="64" className="h-16 w-12 shrink-0 object-cover" />
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.product.name}</p>
                  <p className="truncate text-sm text-ink-3">{item.product.brand}</p>
                  <p className="num text-sm text-ink-3">Qty {item.qty}, size {item.size}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="num mt-5 flex items-baseline justify-between text-xl font-medium"><span>Total amount</span><span>₹{finalTotal}</span></p>
        </aside>
      </div>
    </div>
  );
}
