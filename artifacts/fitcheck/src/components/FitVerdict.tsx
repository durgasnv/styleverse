import { useState } from 'react';
import type { Product } from '../data/mock-data';

// Four-piece fits assembled from the real catalog. Every photo is a studio
// shot on a pale ground, so it reads as a cut-out on the board.
const FITS: string[][] = [
  ['p4', 'p1', 'p3', 'p6'],
  ['p61', 'p62', 'p65', 'p64'],
  ['p67', 'p68', 'p70', 'p69'],
  ['p78', 'p76', 'p80', 'p79'],
  ['p71', 'p73', 'p75', 'p74'],
];

// Where each piece is pasted, as a share of the board.
const SPOTS = [
  'left-0 top-0 w-[50%] -rotate-1',
  'left-[46%] top-[5%] w-[42%] z-10',
  'left-[9%] top-[54%] w-[40%] z-20 rotate-1',
  'left-[52%] top-[58%] w-[34%] z-20 -rotate-2',
];

const VERDICTS = [
  { key: 'fire', label: 'Fire' },
  { key: 'yes', label: 'Yes' },
  { key: 'nah', label: 'Nah' },
] as const;

type Verdict = (typeof VERDICTS)[number]['key'];

export function FitVerdict({ products }: { products: Product[] }) {
  const [round, setRound] = useState(0);
  const [last, setLast] = useState<{ verdict: string; price: number } | null>(null);

  const fits = FITS.map((ids) => ids.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p))).filter(
    (fit) => fit.length > 1,
  );
  const fit = fits.length > 0 ? fits[round % fits.length] : [];
  const total = fit.reduce((sum, p) => sum + p.price, 0);

  const judge = (verdict: Verdict) => {
    setLast({ verdict, price: total });
    setRound((r) => r + 1);
  };

  return (
    <div className="mx-auto w-full max-w-[620px] lg:max-w-[min(620px,calc(56dvh*10/9))]">
      <div className="relative aspect-[10/9]" key={round}>
        {fit.map((p, i) => (
          <figure key={p.id} className={`print lands absolute aspect-square ${SPOTS[i]}`} style={{ '--i': i } as React.CSSProperties}>
            <img src={p.images[0]} alt={p.name} width="1024" height="1024" fetchPriority={i === 0 ? 'high' : 'auto'} />
          </figure>
        ))}
      </div>

      <div className="relative z-30 mt-5 grid grid-cols-3 gap-3">
        {VERDICTS.map((v) => (
          <button key={v.key} type="button" className="verdict justify-center" disabled={fit.length === 0} onClick={() => judge(v.key)}>
            <span className="poster text-4xl">{v.label}</span>
          </button>
        ))}
      </div>
      <p className="num mt-3 min-h-[1lh] text-[0.9375rem] font-medium" aria-live="polite">
        {last ? `You said ${last.verdict} to the last one. ` : ''}
        {fit.length > 0 && `This fit costs ₹${total.toLocaleString('en-IN')}.`}
      </p>
    </div>
  );
}
