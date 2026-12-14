import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Link, Route, Switch, Router as WouterRouter, useLocation } from 'wouter';

import { Navbar } from './components/Navbar';
import { BackButton } from './components/BackButton';
import { IdentityGate } from './components/IdentityGate';
import { PageError } from './components/PageState';
import { useProducts } from './hooks/use-catalog';
import Home from './pages/home';
import Search from './pages/search';
import ProductDetail from './pages/product';
import Bag from './pages/bag';
import Checkout from './pages/checkout';
import Hubs from './pages/hubs';
import HubDetail from './pages/hub-detail';
import Canvas from './pages/canvas';
import Companion from './pages/companion';
import Challenges from './pages/challenges';
import ChallengeDetail from './pages/challenge-detail';
import Collections from './pages/collections';
import CollectionDetail from './pages/collection-detail';
import Wishlist from './pages/wishlist';
import Orders from './pages/orders';
import MyLooks from './pages/my-looks';
import Profile from './pages/profile';
import VoteRoom from './pages/vote-room';

const queryClient = new QueryClient();

function Router() {
  const [location] = useLocation();
  // Every page shows products, so without them the whole page says so once.
  const { products, error, refetch } = useProducts();
  const catalogDown = error !== null && products.length === 0;

  return (
    <div className="board flex min-h-[100dvh] flex-col">
      <a className="skip" href="#main">Skip to content</a>
      <Navbar />
      {location !== '/' && (
        <div className="container pt-2">
          <BackButton />
        </div>
      )}
      <main id="main" className="w-full flex-1">
        {catalogDown ? <PageError onRetry={() => refetch()} /> : <Switch>
          <Route path="/" component={Home} />
          <Route path="/search" component={Search} />
          <Route path="/product/:id" component={ProductDetail} />
          <Route path="/bag" component={Bag} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/hubs" component={Hubs} />
          <Route path="/hubs/:id" component={HubDetail} />
          <Route path="/canvas" component={Canvas} />
          <Route path="/companion" component={Companion} />
          <Route path="/challenges" component={Challenges} />
          <Route path="/challenges/:id" component={ChallengeDetail} />
          <Route path="/collections" component={Collections} />
          <Route path="/collections/:id" component={CollectionDetail} />
          <Route path="/wishlist" component={Wishlist} />
          <Route path="/orders" component={Orders} />
          <Route path="/my-looks" component={MyLooks} />
          <Route path="/profile" component={Profile} />
          <Route path="/vote/:roomId" component={VoteRoom} />
          <Route component={NotFound} />
        </Switch>}
      </main>

      <footer className="toner">
        <div className="container flex flex-col gap-8 py-12 md:flex-row md:items-end md:justify-between">
          <p className="poster text-[clamp(4.5rem,13vw,11rem)]">FitCheck</p>
          <div className="md:pb-4 md:text-right">
            <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 md:justify-end">
              <Link href="/canvas" className="link">Style Canvas</Link>
              <Link href="/hubs" className="link">Hubs</Link>
              <Link href="/challenges" className="link">Challenges</Link>
              <Link href="/search" className="link">Shop</Link>
            </nav>
            <p className="mt-4 text-sm">&copy; {new Date().getFullYear()} FitCheck. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <IdentityGate />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
