import { useState } from 'react';
import { Link } from 'wouter';
import { FitVerdict } from '../components/FitVerdict';
import { ProductCard } from '../components/ProductCard';
import { useProducts, useHubs } from '../hooks/use-catalog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

const DEPARTMENTS = [
  { name: 'Men', image: '/img/men-tshirt.jpg' },
  { name: 'Women', image: '/img/women-dress.jpg' },
  { name: 'Footwear', image: '/img/sneakers.jpg' },
  { name: 'Accessories', image: '/img/sunglasses.jpg' },
  { name: 'Beauty', image: '/img/handbag.jpg' },
];

const CATEGORIES = [
  { name: 'Ethnic Wear', query: 'Ethnic', image: '/img/cat-ethnic.jpg', discount: '50 to 80% off' },
  { name: 'Casual Wear', query: 'Casual', image: '/img/cat-casual.jpg', discount: '40 to 70% off' },
  { name: 'Men’s Activewear', query: 'Activewear', image: '/img/cat-mens-active.jpg', discount: '30 to 60% off' },
  { name: 'Women’s Activewear', query: 'Activewear', image: '/img/cat-womens-active.jpg', discount: '40 to 80% off' },
  { name: 'Western Wear', query: 'Western', image: '/img/cat-western.jpg', discount: 'Min 50% off' },
  { name: 'Sportswear', query: 'Sports', image: '/img/cat-sportswear.jpg', discount: 'Up to 70% off' },
  { name: 'Loungewear', query: 'Lounge', image: '/img/cat-loungewear.jpg', discount: '30 to 50% off' },
  { name: 'Innerwear', query: 'Innerwear', image: '/img/cat-innerwear.jpg', discount: 'Min 40% off' },
  { name: 'Lingerie', query: 'Lingerie', image: '/img/cat-lingerie.jpg', discount: '50 to 70% off' },
  { name: 'Watches', query: 'Watches', image: '/img/cat-watches.jpg', discount: 'Flat 60% off' },
  { name: 'Grooming', query: 'Grooming', image: '/img/cat-grooming.jpg', discount: 'Up to 40% off' },
  { name: 'Beauty & Makeup', query: 'Beauty', image: '/img/cat-beauty.jpg', discount: '20 to 50% off' },
];

function Loading() {
  return <div className="flex justify-center py-16"><Spinner className="size-8" /></div>;
}

export default function Home() {
  const { products, isLoading: productsLoading } = useProducts();
  const { hubs, isLoading: hubsLoading } = useHubs();
  const [hubId, setHubId] = useState<string | null>(null);
  const shownHub = hubs.find((h) => h.id === hubId) ?? hubs[0];

  const trending = products.slice(0, 5);
  const deals = products.filter((p) => p.discountPercent > 50).slice(0, 5);

  return (
    <>
      <section className="container grid items-center gap-x-16 gap-y-10 pt-8 pb-10 lg:min-h-[calc(100svh-var(--nav-height))] lg:max-h-[900px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:py-6">
        <div>
          <h1 className="max-w-none text-[clamp(4.75rem,11.5vw,11rem)]">Fire, yes or nah?</h1>
          <p className="lead mt-5 max-w-[30ch]">Build an outfit, send the link, and let friends vote live.</p>
          <div className="mt-7 flex flex-wrap gap-4">
            <Button asChild size="lg"><Link href="/canvas">Build a fit</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/search">Explore the catalog</Link></Button>
          </div>
        </div>
        <FitVerdict products={products} />
      </section>

      <section className="container pt-(--section-gap-s)">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div>
            <h2 className="text-[clamp(3rem,6vw,5.5rem)]">Pick your aesthetic</h2>
            {hubsLoading ? (
              <Loading />
            ) : (
              <nav aria-label="Style Hubs" className="mt-8">
                {hubs.map((hub) => (
                  <Link
                    key={hub.id}
                    href={`/hubs/${hub.id}`}
                    className="index-row"
                    onMouseEnter={() => setHubId(hub.id)}
                    onFocus={() => setHubId(hub.id)}
                  >
                    <span className="poster text-[2rem] lg:text-[2.75rem]">{hub.name}</span>
                    <span className="num text-sm font-medium">{hub.memberCount.toLocaleString()} members</span>
                  </Link>
                ))}
              </nav>
            )}
          </div>
          {shownHub && (
            <div className="hidden lg:block">
              <figure className="print sticky top-[calc(var(--nav-height)+var(--space-lg))] rotate-1">
                <img src={shownHub.coverImage} alt={shownHub.name} width="800" height="1000" className="!h-auto aspect-[4/5] max-h-[68vh]" />
                <figcaption className="px-2 pt-4 pb-2 text-lg leading-snug">{shownHub.description}</figcaption>
              </figure>
            </div>
          )}
        </div>
        <Button asChild variant="outline" className="mt-8"><Link href="/hubs">Enter Style Hubs</Link></Button>
      </section>

      <section className="container pt-(--section-gap)" aria-label="Offers">
        <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="sheet-fluoro flex -rotate-[0.6deg] flex-col justify-between gap-12 p-6 sm:p-10">
            <p className="poster text-[clamp(5rem,13vw,12rem)]">Get 25% off</p>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <p className="num text-lg font-medium">Up to ₹200 off your first order. T&amp;C apply.</p>
              <p className="text-sm">
                Coupon code
                <span className="poster mt-1 block bg-ink px-4 py-2 text-3xl text-accent select-all">FITCHECK25</span>
              </p>
            </div>
          </div>
          <Link href="/search" className="toner group flex flex-col justify-between gap-12 p-6 no-underline sm:p-10">
            <p className="poster text-[clamp(3rem,6.5vw,6rem)]">Flat 50 to 80% off top brands</p>
            <span className="text-lg font-medium underline underline-offset-4 group-hover:decoration-2">Shop now</span>
          </Link>
        </div>
      </section>

      <section className="container pt-(--section-gap-l)">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2>Trending now</h2>
          <Link href="/search" className="link font-medium">View all</Link>
        </div>
        {productsLoading ? (
          <Loading />
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-(--gap-columns) lg:grid-cols-4 lg:grid-rows-2">
            {trending.map((product, i) => (
              <div key={product.id} className={i === 0 ? 'col-span-2 lg:row-span-2' : 'min-w-0'}>
                <ProductCard product={product} lead={i === 0} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="container pt-(--section-gap)">
        <div className="sheet-lift p-5 sm:p-10">
          <h2>Shop by category</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            {DEPARTMENTS.map((cat) => (
              <Link key={cat.name} href={`/search?c=${encodeURIComponent(cat.name)}`} className="chip min-h-14 gap-3 pr-4 pl-1.5 text-base no-underline">
                <img src={cat.image} alt="" width="44" height="44" className="size-11 object-cover" loading="lazy" />
                {cat.name}
              </Link>
            ))}
          </div>
          <div className="mt-8 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((cat) => (
              <Link key={cat.name} href={`/search?q=${encodeURIComponent(cat.query)}`} className="group flex items-center gap-4 border-t border-rule-2 py-3 no-underline">
                <img src={cat.image} alt="" width="64" height="80" className="h-20 w-16 shrink-0 object-cover" loading="lazy" />
                <span className="min-w-0">
                  <span className="block text-lg leading-tight font-medium group-hover:underline">{cat.name}</span>
                  <span className="num text-sm text-ink-3">{cat.discount}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container pt-(--section-gap-s) pb-(--section-gap)">
        <h2>Deals of the day</h2>
        {productsLoading ? (
          <Loading />
        ) : (
          <ul className="rail mt-6" tabIndex={0} aria-label="Deals of the day">
            {deals.map((product) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
