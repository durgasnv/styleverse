import { request, RequestError } from './request';

export interface SubmittedChallengeEntry {
  id: string;
  productIds: string[];
  creatorName: string;
  creatorId: string;
  voteCount: number;
  totalPrice: number;
  submittedAt: string;
}

export function submitChallengeEntry(
  challengeId: string,
  params: { productIds: string[]; creatorName: string; creatorId: string },
): Promise<SubmittedChallengeEntry> {
  return request(`/api/challenges/${challengeId}/entries`, { method: 'POST', json: params });
}

export async function voteChallengeEntry(challengeId: string, entryId: string, voterId: string): Promise<{ voteCount: number }> {
  try {
    return await request(`/api/challenges/${challengeId}/entries/${entryId}/vote`, { method: 'POST', json: { voterId } });
  } catch (err) {
    if (err instanceof RequestError && err.status === 409) throw new Error('ALREADY_VOTED');
    throw err;
  }
}
