import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from './ui/button';

const KEY = 'fitcheck_age_ack';

export function hasAgeAck(): boolean {
  try {
    return localStorage.getItem(KEY) === 'true';
  } catch {
    return false;
  }
}

function ackAge() {
  try {
    localStorage.setItem(KEY, 'true');
  } catch {
    // localStorage unavailable (e.g. privacy mode) — the gate will just re-prompt next time.
  }
}

export function AgeGate({ onConfirm }: { onConfirm: () => void }) {
  const [, setLocation] = useLocation();
  const [declined, setDeclined] = useState(false);

  if (declined) {
    return (
      <div className="fixed inset-0 z-(--z-toast) grid place-items-center overflow-y-auto bg-scrim p-4">
        <div role="dialog" aria-modal="true" aria-labelledby="age-title" className="sheet-lift w-full max-w-md p-6 sm:p-9">
          <h2 id="age-title">Sorry about that</h2>
          <p className="mt-3">You need to be 18 or older to view this voting room.</p>
          <Button size="lg" onClick={() => setLocation('/')} className="mt-6 w-full">Back to FitCheck</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-(--z-toast) grid place-items-center overflow-y-auto bg-scrim p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="age-title" className="sheet-lift w-full max-w-md p-6 sm:p-9">
        <h2 id="age-title">Are you 18 or older?</h2>
        <p className="mt-3">This voting room may show AI-generated photos and comments from other people.</p>
        <div className="mt-6 grid gap-3">
          <Button
            size="lg"
            onClick={() => {
              ackAge();
              onConfirm();
            }}
          >
            I’m 18 or older
          </Button>
          <Button size="lg" variant="outline" onClick={() => setDeclined(true)}>I’m under 18</Button>
        </div>
      </div>
    </div>
  );
}
