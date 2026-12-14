import { useHubs } from '../hooks/use-catalog';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { PageError, PageLoading } from '../components/PageState';

// One tilted sheet per row of three; the rest sit square on the board.
const TILT = ['-rotate-[0.8deg]', '', '', '', 'rotate-[0.8deg]', '', '', '', '-rotate-[0.6deg]'];

export default function Hubs() {
  const { hubs, isLoading, error, refetch } = useHubs();

  if (error && hubs.length === 0) return <PageError onRetry={() => refetch()} />;

  return (
    <div className="container pt-4 pb-(--section-gap)">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h1 className="max-w-none text-[clamp(4rem,9vw,8rem)]">Style Hubs</h1>
          <p className="lead mt-3">Find your aesthetic, then shop the looks people wear to it.</p>
        </div>
        <Button variant="outline">My Communities</Button>
      </div>

      {isLoading ? (
        <PageLoading />
      ) : (
        <div className="mt-12 grid gap-x-(--gap-columns) gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {hubs.map((hub, i) => (
            <Link key={hub.id} href={`/hubs/${hub.id}`} className={`sheet-lift group flex min-w-0 flex-col p-3 no-underline ${TILT[i % TILT.length]}`}>
              <img src={hub.coverImage} alt="" width="800" height="600" className="aspect-[4/3] w-full object-cover" loading={i > 2 ? 'lazy' : undefined} />
              <div className="flex flex-1 flex-col px-1 pt-5 pb-2">
                <h2 className="text-[2.75rem] group-hover:underline group-hover:decoration-[3px]">{hub.name}</h2>
                <p className="mt-2 flex-1">{hub.description}</p>
                <p className="num mt-5 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-rule-2 pt-3 text-sm">
                  <span>This week: <strong className="font-medium">{hub.weeklyChallenge}</strong></span>
                  <span>{hub.memberCount.toLocaleString()} members</span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
