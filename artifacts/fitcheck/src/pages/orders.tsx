import { Link } from 'wouter';
import { format } from 'date-fns';
import { useStore, type PaymentMethod } from '../hooks/use-store';
import { Button } from '@/components/ui/button';
import { PageEmpty } from '../components/PageState';

const PAID_BY: Record<PaymentMethod, string> = { upi: 'UPI', card: 'Card', cod: 'Cash on delivery' };

export default function Orders() {
  const { state } = useStore();

  if (state.orders.length === 0) {
    return (
      <PageEmpty title="No orders yet" action={<Button asChild><Link href="/search">Start shopping</Link></Button>}>
        Orders you place on this device show up here.
      </PageEmpty>
    );
  }

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <h1 className="page-head max-w-none">Your orders</h1>
      <div className="mt-8 grid gap-6">
        {state.orders.map((order) => (
          <article key={order.id} className="sheet grid gap-x-12 gap-y-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <ul className="min-w-0">
              {order.items.map((item, i) => (
                <li key={i} className="flex gap-4 border-b border-rule-2 py-3 first:pt-0 last:border-b-0">
                  <img src={item.image} alt="" width="60" height="80" className="h-20 w-15 shrink-0 object-cover" />
                  <div className="min-w-0">
                    <Link href={`/product/${item.productId}`} className="block truncate text-lg font-medium no-underline hover:underline">{item.name}</Link>
                    <p className="num text-sm text-ink-3">{item.brand}, size {item.size}, qty {item.qty}</p>
                    <p className="num">₹{item.price * item.qty}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="min-w-0">
              <h2 className="num text-3xl">{order.id}</h2>
              <dl className="num mt-3 space-y-2">
                <div className="flex justify-between gap-4"><dt>Placed</dt><dd>{format(new Date(order.placedAt), 'd MMM yyyy')}</dd></div>
                <div className="flex justify-between gap-4"><dt>Payment</dt><dd>{PAID_BY[order.paymentMethod]}</dd></div>
                <div className="flex justify-between gap-4 border-t border-ink pt-2 text-lg font-medium"><dt>Total</dt><dd>₹{order.total}</dd></div>
              </dl>
              <p className="mt-4 break-words">
                {order.address.firstName} {order.address.lastName}
                <br />
                {order.address.street}, {order.address.city} {order.address.pincode}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
