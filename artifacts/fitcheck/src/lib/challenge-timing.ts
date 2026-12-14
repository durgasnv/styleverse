import { formatDistanceToNow } from 'date-fns';

/** Whether a challenge is still open, and how to say so. */
export function challengeTiming(endsAt: string) {
  const end = new Date(endsAt);
  const msLeft = end.getTime() - Date.now();
  const ended = msLeft <= 0;
  const endingSoon = !ended && msLeft < 86400000;
  return {
    ended,
    endingSoon,
    label: ended ? 'Ended' : endingSoon ? 'Ending soon' : 'Time left',
    text: formatDistanceToNow(end, { addSuffix: ended }),
  };
}
