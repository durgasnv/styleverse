const UNREACHABLE = 'FitCheck can’t be reached right now. Try again in a moment.';

export class RequestError extends Error {
  /** 0 when the server never answered. */
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Calls our API. Every failure becomes a RequestError whose message is fit to show a shopper. */
export async function request<T>(url: string, options: { method?: string; json?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const { method, json, signal } = options;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      signal,
      ...(json !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) }),
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new RequestError(0, UNREACHABLE);
  }
  if (!res.ok) throw new RequestError(res.status, (await res.json().catch(() => null))?.error || UNREACHABLE);
  return res.status === 204 ? (undefined as T) : res.json();
}
