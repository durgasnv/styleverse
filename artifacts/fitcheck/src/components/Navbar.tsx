import { Link, useLocation } from 'wouter';
import { Search, Heart, ShoppingBag, User, Menu, X, ChevronDown } from 'lucide-react';
import { useStore } from '../hooks/use-store';
import { useIdentity } from '../hooks/use-identity';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const CATEGORIES = ['Men', 'Women', 'Kids', 'Home & Living', 'Beauty'].map((name) => ({
  label: name,
  href: `/search?c=${encodeURIComponent(name)}`,
}));

const MAIN = [
  { label: 'Style Canvas', href: '/canvas' },
  { label: 'Hubs', href: '/hubs' },
  { label: 'Challenges', href: '/challenges' },
  { label: 'Companion', href: '/companion' },
];

const SAVED = [
  { label: 'Wishlist', href: '/wishlist' },
  { label: 'My Looks', href: '/my-looks' },
  { label: 'Saved Collections', href: '/collections' },
];

function NavMenu({ label, links }: { label: string; links: { label: string; href: string }[] }) {
  return (
    <div className="group relative flex h-full items-center">
      <button type="button" className="flex h-full items-center gap-1 px-3 text-[0.9375rem] font-medium" aria-haspopup="true">
        {label} <ChevronDown className="size-3.5" aria-hidden="true" />
      </button>
      <div className="sheet-lift invisible absolute top-full left-0 z-(--z-dropdown) w-52 p-2 opacity-0 transition-opacity duration-(--dur-micro) group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="block px-3 py-2.5 text-[0.9375rem] no-underline hover:bg-accent">
            {l.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function Count({ n }: { n: number }) {
  if (n === 0) return null;
  return (
    <span className="num absolute -top-1 -right-1 grid h-5 min-w-5 place-content-center bg-accent px-1 text-xs leading-none font-medium text-accent-ink">
      {n}
    </span>
  );
}

export function Navbar() {
  const { state } = useStore();
  const identity = useIdentity();
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const closeMenu = () => setMobileMenuOpen(false);

  const searchForm = (id: string, placeholder: string) => (
    <form onSubmit={handleSearch} role="search" className="flex h-11 w-full items-center gap-2 border border-ink bg-paper-3 px-3 focus-within:outline-2 focus-within:outline-focus focus-within:outline-offset-2">
      <Search className="size-4 shrink-0" aria-hidden="true" />
      <label htmlFor={id} className="visually-hidden">Search products</label>
      <input
        id={id}
        type="text"
        placeholder={placeholder}
        className="w-full min-w-0 bg-transparent text-base outline-none lg:text-[0.9375rem]"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />
    </form>
  );

  return (
    <>
      <header className="sticky top-0 z-(--z-sticky-nav) pt-3">
        <div className="container">
          <div className="sheet-lift flex h-16 items-center gap-1 px-3 lg:px-5">
            <button type="button" aria-label="Open menu" className="grid size-11 place-content-center lg:hidden" onClick={() => setMobileMenuOpen(true)}>
              <Menu className="size-6" aria-hidden="true" />
            </button>

            <Link href="/" aria-label="FitCheck home" className="poster mr-auto text-[2rem] no-underline lg:mr-5">
              FitCheck
            </Link>

            <nav aria-label="Main" className="mr-auto hidden h-full items-center lg:flex">
              <NavMenu label="Shop" links={CATEGORIES} />
              {MAIN.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={location.startsWith(l.href) ? 'page' : undefined}
                  className={cn(
                    'px-3 text-[0.9375rem] font-medium whitespace-nowrap no-underline hover:underline',
                    location.startsWith(l.href) && 'underline decoration-2',
                  )}
                >
                  {l.label}
                </Link>
              ))}
              <NavMenu label="Saved" links={SAVED} />
            </nav>

            <div className="mr-2 hidden w-56 xl:block">{searchForm('nav-search', 'Search the catalog')}</div>

            <Link href="/profile" aria-label="Profile" className="hidden size-11 place-content-center hover:bg-paper-4 sm:grid">
              <User className="size-5" aria-hidden="true" />
            </Link>
            <Link href="/wishlist" aria-label={`Wishlist, ${state.wishlist.length} saved`} className="relative grid size-11 place-content-center hover:bg-paper-4">
              <Heart className="size-5" aria-hidden="true" />
              <Count n={state.wishlist.length} />
            </Link>
            <Link href="/bag" aria-label={`Bag, ${state.bag.reduce((acc, item) => acc + item.qty, 0)} items`} className="relative grid size-11 place-content-center hover:bg-paper-4">
              <ShoppingBag className="size-5" aria-hidden="true" />
              <Count n={state.bag.reduce((acc, item) => acc + item.qty, 0)} />
            </Link>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-(--z-modal) bg-scrim lg:hidden" onClick={closeMenu}>
          <div className="absolute inset-y-0 left-0 flex w-5/6 max-w-sm flex-col overflow-y-auto bg-paper-3 p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="poster text-[2rem]">FitCheck</span>
              <button type="button" aria-label="Close menu" className="grid size-11 place-content-center" onClick={closeMenu}>
                <X className="size-6" aria-hidden="true" />
              </button>
            </div>
            <Link href="/profile" className="link mt-1 text-sm" onClick={closeMenu}>
              {identity?.username ? `${identity.username}, view profile` : 'View profile'}
            </Link>

            <nav aria-label="Menu" className="mt-6 flex flex-col">
              {MAIN.map((l) => (
                <Link key={l.href} href={l.href} className="poster border-t border-rule-2 py-3 text-3xl no-underline" onClick={closeMenu}>
                  {l.label}
                </Link>
              ))}
              {SAVED.map((l) => (
                <Link key={l.href} href={l.href} className="border-t border-rule-2 py-3 text-lg no-underline" onClick={closeMenu}>
                  {l.label}
                </Link>
              ))}
            </nav>

            <div className="mt-6">{searchForm('menu-search', 'Search the catalog')}</div>
            <div className="mt-4 flex flex-wrap gap-2 pb-6">
              {CATEGORIES.map((c) => (
                <Link key={c.href} href={c.href} className="chip min-h-11 no-underline" onClick={closeMenu}>
                  {c.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
