import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useStore, type Address, type PaymentMethod } from '../hooks/use-store';
import { useBag } from '../hooks/use-bag';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageEmpty, PageLoading } from '../components/PageState';

const PAYMENT_METHODS: { key: PaymentMethod; label: string }[] = [
  { key: 'upi', label: 'UPI' },
  { key: 'card', label: 'Credit or debit card' },
  { key: 'cod', label: 'Cash on delivery' },
];

// At least one character that isn't a space.
const NOT_BLANK = '.*\\S.*';

export default function Checkout() {
  const { state, saveAddress, placeOrder } = useStore();
  const { items: bagItems, coupon, totals, isLoading } = useBag();
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<1 | 2>(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [orderId, setOrderId] = useState<string | null>(null);
  const address = state.address;

  // Redirect out of an empty-bag checkout as an effect, not as a render side effect.
  useEffect(() => {
    if (!isLoading && !orderId && bagItems.length === 0) {
      setLocation('/bag');
    }
  }, [isLoading, orderId, bagItems.length, setLocation]);

  if (isLoading) return <PageLoading />;

  if (orderId) {
    return (
      <PageEmpty
        title="Order confirmed"
        action={
          <>
            <Button onClick={() => setLocation('/orders')}>View your orders</Button>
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

  // The browser has already checked the fields by the time either submit handler runs.
  const handleAddress = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const field = (name: keyof Address) => String(data.get(name) ?? '').trim();
    saveAddress({
      firstName: field('firstName'),
      lastName: field('lastName'),
      street: field('street'),
      city: field('city'),
      pincode: field('pincode'),
    });
    setStep(2);
  };

  // Payment details are checked for shape only. They are never read or stored.
  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return setStep(1);
    const id = `ORD${Math.floor(Math.random() * 100000000).toString().padStart(8, '0')}`;
    setOrderId(id);
    placeOrder({
      id,
      placedAt: new Date().toISOString(),
      items: bagItems.map(({ product, size, qty }) => ({
        productId: product.id,
        name: product.name,
        brand: product.brand,
        image: product.images[0],
        size,
        qty,
        price: product.price,
      })),
      total: totals.total,
      paymentMethod,
      address,
    });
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

            {step === 1 || !address ? (
              <form onSubmit={handleAddress} className="mt-5 grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="first">First name</Label><Input id="first" name="firstName" required pattern={NOT_BLANK} title="Enter your first name" autoComplete="given-name" defaultValue={address?.firstName} className="mt-2" /></div>
                <div><Label htmlFor="last">Last name</Label><Input id="last" name="lastName" required pattern={NOT_BLANK} title="Enter your last name" autoComplete="family-name" defaultValue={address?.lastName} className="mt-2" /></div>
                <div className="sm:col-span-2"><Label htmlFor="address">Address</Label><Input id="address" name="street" required pattern={NOT_BLANK} title="Enter your address" autoComplete="street-address" defaultValue={address?.street} className="mt-2" /></div>
                <div><Label htmlFor="city">City</Label><Input id="city" name="city" required pattern={NOT_BLANK} title="Enter your city" autoComplete="address-level2" defaultValue={address?.city} className="mt-2" /></div>
                <div><Label htmlFor="pin">Pincode</Label><Input id="pin" name="pincode" required pattern="[1-9][0-9]{5}" title="A pincode has 6 digits" maxLength={6} inputMode="numeric" autoComplete="postal-code" defaultValue={address?.pincode} className="num mt-2" /></div>
                <Button type="submit" size="lg" className="mt-2 sm:col-span-2">Deliver here</Button>
              </form>
            ) : (
              <p className="mt-3 break-words">
                <span className="font-medium">{address.firstName} {address.lastName}</span>
                <br />
                {address.street}, {address.city} {address.pincode}
              </p>
            )}
          </section>

          <section className="border-t border-ink py-7">
            <h2 className="text-3xl">2. Payment method</h2>
            {step === 2 && (
              <form onSubmit={handlePlaceOrder}>
                <div className="mt-5 flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <button key={m.key} type="button" className="chip min-h-11 text-base" aria-pressed={paymentMethod === m.key} onClick={() => setPaymentMethod(m.key)}>
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="mt-6 max-w-md">
                  {paymentMethod === 'upi' && (
                    <>
                      <Label htmlFor="upi">UPI ID</Label>
                      <Input id="upi" required pattern="[A-Za-z0-9._\-]+@[A-Za-z]+" title="A UPI ID looks like name@bank" placeholder="username@upi" autoComplete="off" className="mt-2" />
                    </>
                  )}
                  {paymentMethod === 'card' && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2"><Label htmlFor="card">Card number</Label><Input id="card" required pattern="([0-9] ?){13,19}" title="Enter the 13 to 19 digits on your card" inputMode="numeric" autoComplete="cc-number" className="num mt-2" /></div>
                      <div><Label htmlFor="exp">Expiry</Label><Input id="exp" required pattern="(0[1-9]|1[0-2])/[0-9]{2}" title="Enter the expiry as MM/YY" placeholder="MM/YY" autoComplete="cc-exp" className="num mt-2" /></div>
                      <div><Label htmlFor="cvv">CVV</Label><Input id="cvv" type="password" required pattern="[0-9]{3,4}" title="Enter the 3 or 4 digit CVV" maxLength={4} inputMode="numeric" autoComplete="cc-csc" className="num mt-2" /></div>
                    </div>
                  )}
                  {paymentMethod === 'cod' && <p className="num">Please keep ₹{totals.total} ready in cash or UPI when the delivery executive arrives.</p>}
                  <Button type="submit" size="lg" className="num mt-6 w-full">
                    {paymentMethod === 'cod' ? 'Place order' : `Pay ₹${totals.total}`}
                  </Button>
                </div>
              </form>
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
          <dl className="num mt-5 space-y-2">
            <div className="flex justify-between gap-4"><dt>Items</dt><dd>₹{totals.mrp - totals.discount}</dd></div>
            {coupon && <div className="flex justify-between gap-4"><dt>{coupon}</dt><dd>-₹{totals.couponOff}</dd></div>}
            <div className="flex justify-between gap-4"><dt>Shipping fee</dt><dd>{totals.delivery === 0 ? 'Free' : `₹${totals.delivery}`}</dd></div>
            <div className="flex items-baseline justify-between gap-4 border-t border-ink pt-3 text-xl font-medium"><dt>Total amount</dt><dd>₹{totals.total}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
