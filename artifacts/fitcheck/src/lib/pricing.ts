/** The one place bag and checkout totals come from, so the two can't disagree. */

export const COUPON = { code: 'FITCHECK25', percent: 25, maxOff: 200 };
const FREE_DELIVERY_ABOVE = 999;
const DELIVERY_FEE = 99;

export interface PricedItem {
  price: number;
  mrp: number;
  qty: number;
}

export interface Totals {
  mrp: number;
  discount: number;
  couponOff: number;
  delivery: number;
  total: number;
}

/** Why a typed code can't be used, or null when it can. */
export function couponProblem(code: string, pastOrders: number): string | null {
  const typed = code.trim().toUpperCase();
  if (!typed) return 'Enter a promo code first.';
  if (typed !== COUPON.code) return `That code isn’t valid. Try ${COUPON.code}.`;
  if (pastOrders > 0) return `${COUPON.code} is for your first order only.`;
  return null;
}

export function priceItems(items: PricedItem[], coupon: string | null): Totals {
  const mrp = items.reduce((sum, i) => sum + i.mrp * i.qty, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const couponOff = coupon === COUPON.code ? Math.min(Math.round((subtotal * COUPON.percent) / 100), COUPON.maxOff) : 0;
  const delivery = subtotal > FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  return { mrp, discount: mrp - subtotal, couponOff, delivery, total: subtotal - couponOff + delivery };
}
