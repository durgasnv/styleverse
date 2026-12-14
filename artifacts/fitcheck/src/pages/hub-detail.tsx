import { useRoute, Link } from 'wouter';
import { useHubs, useProducts } from '../hooks/use-catalog';
import { Button } from '@/components/ui/button';
import { useState, useMemo } from 'react';
import { ProductCard } from '../components/ProductCard';
import { PageEmpty, PageError, PageLoading } from '../components/PageState';

export default function HubDetail() {
  const [, params] = useRoute('/hubs/:id');
  const { hubs, isLoading: hubsLoading, error, refetch } = useHubs();
  const { products, isLoading: productsLoading } = useProducts();
  const hub = hubs.find(h => h.id === params?.id);
  const [joined, setJoined] = useState(false);

  // Products actually tagged for this aesthetic, padded with other products only if
  // there aren't enough matches.
  const matchingProducts = useMemo(() => {
    if (!hub) return [];
    const tagged = products.filter(p =>
      p.description.toLowerCase().includes(hub.aestheticTag) ||
      p.occasionTags.includes(hub.aestheticTag)
    );
    if (tagged.length >= 8) return tagged.slice(0, 8);
    const fillers = products.filter(p => !tagged.includes(p)).slice(0, 8 - tagged.length);
    return [...tagged, ...fillers];
  }, [hub, products]);

  if (hubsLoading) return <PageLoading />;
  if (!hub && error) return <PageError onRetry={() => refetch()} />;
  if (!hub) {
    return (
      <PageEmpty title="Hub not found" action={<Button asChild><Link href="/hubs">See all hubs</Link></Button>} />
    );
  }

  return (
    <div className="pb-(--section-gap)">
      <section className="container grid items-center gap-x-16 gap-y-8 pt-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h1 className="text-[clamp(4rem,8.5vw,8rem)]">{hub.name}</h1>
          <p className="lead mt-4 max-w-[34ch]">{hub.description}</p>
          <p className="num mt-4 font-medium">{hub.memberCount.toLocaleString()} members</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button variant={joined ? 'secondary' : 'default'} aria-pressed={joined} onClick={() => setJoined(!joined)}>
              {joined ? 'Joined' : 'Join community'}
            </Button>
            <Button variant="outline">Discuss</Button>
            <Button variant="outline">Share</Button>
          </div>
        </div>
        <figure className="print rotate-1">
          <img src={hub.coverImage} alt="" width="1200" height="800" className="!h-auto aspect-[3/2]" />
        </figure>
      </section>

      <section className="container pt-(--section-gap-s)">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="sheet-fluoro flex flex-col justify-between gap-10 p-6 sm:p-10">
            <div>
              <p className="text-lg font-medium">Challenge of the week</p>
              <h2 className="mt-2 text-[clamp(3.5rem,7vw,6.5rem)]">{hub.weeklyChallenge}</h2>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <p className="max-w-[36ch]">Submit your best look. The three outfits with the most votes win credit and profile badges.</p>
              <Button asChild variant="outline"><Link href="/challenges">View submissions</Link></Button>
            </div>
          </div>

          <div className="sheet flex flex-col p-6 sm:p-8">
            <h3>Top creators</h3>
            <ul className="mt-3">
              {hub.topCreators.map((creator) => (
                <li key={creator.name} className="flex items-center justify-between gap-4 border-t border-rule-2 py-2">
                  <span className="truncate text-lg">{creator.name}</span>
                  <Button variant="link" size="sm" aria-label={`Follow ${creator.name}`}>Follow</Button>
                </li>
              ))}
            </ul>
            <div className="mt-auto border-t border-rule-2 pt-6">
              <h3>Have a look to share?</h3>
              <p className="mt-1 mb-4">Paste one together in the Style Canvas.</p>
              <Button asChild variant="outline"><Link href="/canvas">Open Canvas</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <section className="container pt-(--section-gap-s)">
        <h2>Trending in {hub.name}</h2>
        {productsLoading ? (
          <PageLoading />
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-(--gap-columns) lg:grid-cols-4">
            {matchingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
