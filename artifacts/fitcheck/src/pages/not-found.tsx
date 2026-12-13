import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { PageEmpty } from '../components/PageState';

export default function NotFound() {
  return (
    <PageEmpty title="Page not found" action={<Button asChild><Link href="/">Back to FitCheck</Link></Button>}>
      The link may be old, or the address has a typo in it.
    </PageEmpty>
  );
}
