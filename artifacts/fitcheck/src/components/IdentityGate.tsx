import { useState } from 'react';
import { useIdentity, identify } from '../hooks/use-identity';
import { Button } from './ui/button';
import { Input } from './ui/input';

export function IdentityGate() {
  const identity = useIdentity();
  const [username, setUsername] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (identity) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setError(null);
    try {
      await identify(trimmed);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-(--z-toast) grid place-items-center overflow-y-auto bg-scrim p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="gate-title" className="sheet-lift w-full max-w-md -rotate-[0.5deg] p-6 sm:p-9">
        <h2 id="gate-title" className="text-[3.5rem]">Who’s judging?</h2>
        <p className="mt-3">Welcome to FitCheck. Pick the name people see when you save looks, vote, and share.</p>
        <form onSubmit={handleSubmit} className="mt-6">
          <label htmlFor="display-name" className="font-medium">Display name</label>
          <Input
            id="display-name"
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. priya_styles"
            autoComplete="nickname"
            maxLength={40}
            className="mt-2"
          />
          {error && <p role="alert" className="mt-2 font-medium text-error">{error}</p>}
          <Button type="submit" size="lg" disabled={submitting || !username.trim()} className="mt-4 w-full">
            {submitting ? 'Continuing…' : 'Continue'}
          </Button>
        </form>
      </div>
    </div>
  );
}
