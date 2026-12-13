import type { ReactNode } from 'react';
import { Spinner } from '@/components/ui/spinner';

export function PageLoading() {
  return <div className="flex justify-center py-32"><Spinner className="size-8" /></div>;
}

/** Nothing to show: what is missing, why, and the one way forward. */
export function PageEmpty({ title, children, action, as: Head = 'h1' }: { title: string; children?: ReactNode; action?: ReactNode; as?: 'h1' | 'h2' }) {
  return (
    <div className="container pt-6 pb-(--section-gap)">
      <div className="sheet-lift max-w-3xl -rotate-[0.5deg] p-6 sm:p-12">
        <Head className="max-w-none text-(length:--text-display-s)">{title}</Head>
        {children && <p className="lead mt-4">{children}</p>}
        {action && <div className="mt-8 flex flex-wrap gap-4">{action}</div>}
      </div>
    </div>
  );
}
