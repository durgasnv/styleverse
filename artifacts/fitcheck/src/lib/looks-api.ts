import { request, RequestError } from './request';

export interface Look {
  id: string;
  userId: string;
  name: string;
  productIds: string[];
  companionScore?: number;
  createdAt: string;
}

export function createLook(params: {
  userId: string;
  name: string;
  productIds: string[];
  companionScore?: number;
}): Promise<Look> {
  return request('/api/looks', { method: 'POST', json: params });
}

export function fetchLooks(userId: string): Promise<Look[]> {
  return request(`/api/looks?userId=${encodeURIComponent(userId)}`);
}

export async function deleteLook(id: string, userId: string): Promise<void> {
  try {
    await request(`/api/looks/${id}?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' });
  } catch (err) {
    // Already gone is what was asked for.
    if (!(err instanceof RequestError && err.status === 404)) throw err;
  }
}
