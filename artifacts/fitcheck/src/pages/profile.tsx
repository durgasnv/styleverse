import { useStore } from '../hooks/use-store';
import { useIdentity } from '../hooks/use-identity';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';

export default function Profile() {
  const { state, resetState } = useStore();
  const identity = useIdentity();

  const handleReset = () => {
    if (confirm("Are you sure? This will delete your bag, wishlist, and all saved data.")) {
      resetState();
      window.location.href = "/";
    }
  };

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <h1 className="page-head max-w-none">My account</h1>

      <div className="mt-8 grid items-start gap-(--gap-columns) lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div className="sheet p-6">
          <h2 className="text-4xl">{identity?.username ?? 'FitCheck User'}</h2>
          <p className="mt-2 text-ink-3">This name is shown when you save looks, vote, and share.</p>
          <nav aria-label="Account" className="mt-5 flex flex-col">
            <Link href="/orders" className="flex min-h-12 items-center border-t border-rule-2 text-lg no-underline hover:underline">Orders</Link>
            {['Preferences', 'Saved cards', 'Log out'].map((label) => (
              <button key={label} type="button" className="min-h-12 border-t border-rule-2 text-left text-lg hover:underline">
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="sheet-lift divide-y divide-rule-2 px-6 sm:px-10">
          <section className="py-8">
            <h2>Style preferences</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-3">
              <div><dt className="text-sm text-ink-3">Current mood</dt><dd className="text-xl font-medium capitalize">{state.prefs.mood}</dd></div>
              <div><dt className="text-sm text-ink-3">Current weather</dt><dd className="text-xl font-medium capitalize">{state.prefs.weather}</dd></div>
              <div><dt className="text-sm text-ink-3">Skin tone</dt><dd className="text-xl font-medium capitalize">{state.prefs.skinTone}</dd></div>
            </dl>
            <p className="mt-5">Change these on the <Link href="/companion" className="link">Style Companion</Link> page.</p>
          </section>

          <section className="flex flex-wrap items-end justify-between gap-6 py-8">
            <div>
              <h2>Reset app data</h2>
              <p className="mt-3 max-w-[52ch]">This clears what FitCheck has stored in this browser. Your bag, wishlist, collections and order history will be lost.</p>
            </div>
            <Button onClick={handleReset} variant="destructive">Reset data</Button>
          </section>
        </div>
      </div>
    </div>
  );
}
