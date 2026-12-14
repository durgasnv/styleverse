import type { Product } from '../data/mock-data';
import { couponProblem, priceItems } from '../lib/pricing';
import { useProducts } from './use-catalog';
import { useStore } from './use-store';

/** The bag with its products filled in, and the totals for it. */
export function useBag() {
  const { state } = useStore();
  const { products, isLoading } = useProducts();

  const items = state.bag.flatMap((item) => {
    const product = products.find((p): p is Product => p.id === item.productId);
    return product ? [{ ...item, product }] : [];
  });

  // Checked again here: a coupon applied earlier stops counting once an order has used it.
  const coupon = state.coupon && couponProblem(state.coupon, state.orders.length) === null ? state.coupon : null;
  const totals = priceItems(items.map((i) => ({ price: i.product.price, mrp: i.product.mrp, qty: i.qty })), coupon);

  return { items, itemCount: items.reduce((n, i) => n + i.qty, 0), coupon, totals, isLoading };
}
