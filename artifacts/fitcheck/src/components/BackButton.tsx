import { useLocation } from 'wouter';
import { ArrowLeft } from 'lucide-react';

export function BackButton() {
  const [, setLocation] = useLocation();

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      setLocation('/');
    }
  };

  return (
    <button type="button" onClick={handleBack} className="flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium hover:underline">
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back
    </button>
  );
}
