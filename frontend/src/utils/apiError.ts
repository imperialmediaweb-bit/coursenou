import axios from 'axios';

/**
 * The message to show for a failed request: the server's own explanation when
 * it sent one, otherwise the caller's fallback.
 *
 * The API reports errors as `{ error: "..." }`. Reading any other field shows
 * the generic fallback even when the server said exactly what to fix.
 */
export function apiError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: unknown; message?: unknown } | undefined;
    if (typeof data?.error === 'string' && data.error) return data.error;
    if (typeof data?.message === 'string' && data.message) return data.message;
  }
  return fallback;
}

/** The HTTP status of a failed request, if there was a response at all. */
export function apiStatus(err: unknown): number | undefined {
  return axios.isAxiosError(err) ? err.response?.status : undefined;
}
