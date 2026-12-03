import { type AppError, type AppErrorCode, appError, err, ok, type Result } from '@/core';

/** Where the long-lived refresh token is kept (Keychain / Keystore on devices). */
export interface TokenStorage {
  load(): Promise<string | null>;
  save(refreshToken: string): Promise<void>;
  clear(): Promise<void>;
}

export interface Tokens {
  readonly accessToken: string;
  readonly refreshToken: string;
}

export interface RequestOptions {
  readonly body?: unknown;
  readonly query?: Record<string, string | undefined>;
  /** Public endpoints (login, sign-up) send no token and never trigger a refresh. */
  readonly auth?: boolean;
}

export interface HttpClient {
  request(method: string, path: string, options?: RequestOptions): Promise<unknown>;
  setTokens(tokens: Tokens): Promise<void>;
  clearTokens(): Promise<void>;
  hasCredentials(): Promise<boolean>;
  refreshToken(): Promise<string | null>;
}

export interface HttpClientOptions {
  readonly baseUrl: string;
  readonly storage: TokenStorage;
  readonly fetchImpl?: typeof fetch;
  /** Called when the session can no longer be renewed, so the app can go to the login screen. */
  readonly onSignedOut?: () => void;
}

export const isAppError = (value: unknown): value is AppError =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as AppError).code === 'string' &&
  typeof (value as AppError).message === 'string';

/** Turns a thrown `AppError` into a `Result`. Anything else is a bug and keeps propagating. */
export async function attempt<T>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    return ok(await run());
  } catch (error) {
    if (isAppError(error)) return err(error);
    throw error;
  }
}

function codeFor(status: number): AppErrorCode {
  if (status === 400 || status === 422) return 'validation';
  if (status === 401 || status === 403) return 'unauthorized';
  if (status === 404) return 'not-found';
  // Too many attempts is reported like any "try again later" conflict.
  if (status === 409 || status === 429) return 'conflict';
  return 'unknown';
}

function messageOf(body: unknown, status: number): string {
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join(', ');
  return typeof message === 'string' ? message : `Request failed (${status})`;
}

export function createHttpClient(options: HttpClientOptions): HttpClient {
  const send = options.fetchImpl ?? ((input, init) => fetch(input, init));
  let accessToken: string | null = null;
  let renewing: Promise<boolean> | null = null;

  async function call(method: string, path: string, opts: RequestOptions, token: string | null) {
    const query = Object.entries(opts.query ?? {}).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    );
    const url = `${options.baseUrl}${path}${query.length ? `?${new URLSearchParams(query)}` : ''}`;
    let response: Response;
    try {
      response = await send(url, {
        method,
        headers: {
          Accept: 'application/json',
          ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      });
    } catch (cause) {
      throw appError('network', 'Could not reach the server', cause);
    }
    const text = await response.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        throw appError('unknown', `Server sent an unreadable answer (${response.status})`);
      }
    }
    return { status: response.status, json };
  }

  /** Exchanges the stored refresh token for a new pair. One call at a time, shared by all waiters. */
  function renew(): Promise<boolean> {
    renewing ??= (async () => {
      const stored = await options.storage.load();
      if (!stored) return false;
      const result = await call('POST', '/auth/refresh', { body: { refreshToken: stored } }, null);
      if (result.status === 401) {
        await clearTokens();
        options.onSignedOut?.();
        return false;
      }
      if (result.status < 200 || result.status >= 300) {
        throw appError(codeFor(result.status), messageOf(result.json, result.status));
      }
      const tokens = result.json as Tokens;
      await setTokens(tokens);
      return true;
    })().finally(() => {
      renewing = null;
    });
    return renewing;
  }

  async function setTokens(tokens: Tokens) {
    accessToken = tokens.accessToken;
    await options.storage.save(tokens.refreshToken);
  }

  async function clearTokens() {
    accessToken = null;
    await options.storage.clear();
  }

  async function request(method: string, path: string, opts: RequestOptions = {}) {
    const authenticated = opts.auth !== false;
    if (authenticated && !accessToken && !(await renew())) {
      throw appError('unauthorized', 'Please log in');
    }
    let result = await call(method, path, opts, authenticated ? accessToken : null);
    if (authenticated && result.status === 401) {
      if (!(await renew())) throw appError('unauthorized', 'Please log in');
      result = await call(method, path, opts, accessToken);
    }
    if (result.status < 200 || result.status >= 300) {
      throw appError(codeFor(result.status), messageOf(result.json, result.status));
    }
    return result.json;
  }

  return {
    request,
    setTokens,
    clearTokens,
    hasCredentials: async () => accessToken !== null || (await options.storage.load()) !== null,
    refreshToken: () => options.storage.load(),
  };
}
