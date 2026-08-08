const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const TOKEN_KEY = 'carelink_token';

/**
 * Carries the backend's parsed error body, not just a status text.
 *
 * This matters more than it looks. Several backend errors are structured and
 * the UI is expected to render their contents — most importantly the go-online
 * gate, which returns { message, missing_verifications: [...] }. Collapsing
 * everything to `new Error(res.statusText)` would throw away the single most
 * useful message in the product.
 */
export class ApiError extends Error {
  status: number;
  body: any;

  constructor(status: number, body: any) {
    const message =
      (body && typeof body.message === 'string' && body.message) ||
      (Array.isArray(body?.message) && body.message.join(', ')) ||
      `Request failed (${status})`;
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }

  /** Validation errors from the global ValidationPipe arrive as a string[]. */
  get validationMessages(): string[] {
    return Array.isArray(this.body?.message) ? this.body.message : [];
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestOptions {
  /** Skip attaching the bearer token (used for the two @Public auth routes). */
  anonymous?: boolean;
  signal?: AbortSignal;
}

async function request<T>(
  method: Method,
  path: string,
  body?: unknown,
  opts: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();

  if (!opts.anonymous && token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: opts.signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    // fetch only rejects on network-level failure, so this is genuinely
    // "backend unreachable" rather than any HTTP error status.
    throw new ApiError(0, {
      message: 'Cannot reach the CareLink server. Is the backend running?',
    });
  }

  // 204 and empty bodies are legitimate; don't try to parse them.
  const text = await res.text();
  let parsed: any = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401) {
      // 7-day JWTs mean this fires rarely, which is exactly why it would be
      // untested and broken when it finally does. Handle it from day one.
      clearToken();
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login?expired=1');
      }
    }
    throw new ApiError(res.status, parsed);
  }

  return parsed as T;
}

export const api = {
  get: <T>(path: string, opts?: RequestOptions) => request<T>('GET', path, undefined, opts),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>('POST', path, body, opts),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>('PATCH', path, body, opts),
  delete: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>('DELETE', path, body, opts),
};
