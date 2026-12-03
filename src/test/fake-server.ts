import type { TokenStorage } from '@/shared/data/api/http';

export interface Call {
  method: string;
  path: string;
  query: Record<string, string>;
  headers: Record<string, string>;
  body: unknown;
}

type Reply = { status?: number; json?: unknown; text?: string } | Error;
type Handler = (call: Call) => Reply | Promise<Reply>;

/** A tiny stand-in for the network: routes "METHOD /path" to a handler and records every call. */
export function fakeServer(routes: Record<string, Handler | Reply>) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: string, init: RequestInit = {}) => {
    const url = new URL(input);
    const call: Call = {
      method: init.method ?? 'GET',
      path: url.pathname.replace(/^\/api\/v1/, ''),
      query: Object.fromEntries(url.searchParams),
      headers: (init.headers ?? {}) as Record<string, string>,
      body: init.body ? JSON.parse(String(init.body)) : undefined,
    };
    calls.push(call);
    const route = routes[`${call.method} ${call.path}`];
    if (!route) return new Response(JSON.stringify({ message: 'No route' }), { status: 404 });
    const reply = typeof route === 'function' ? await route(call) : route;
    if (reply instanceof Error) throw reply;
    return new Response(
      reply.text ?? (reply.json === undefined ? '' : JSON.stringify(reply.json)),
      {
        status: reply.status ?? 200,
      },
    );
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

export function memoryTokens(
  initial: string | null = null,
): TokenStorage & { value: () => string | null } {
  let token = initial;
  return {
    load: async () => token,
    save: async (value) => {
      token = value;
    },
    clear: async () => {
      token = null;
    },
    value: () => token,
  };
}

export const SESSION: {
  userId: string;
  name: string;
  role: string;
  mustChangePassword: boolean;
  customerId: string | null;
  staffId: string | null;
} = {
  userId: 'u1',
  name: 'Owner',
  role: 'owner',
  mustChangePassword: false,
  customerId: null,
  staffId: null,
};

export const authReply = (access = 'access-1', refresh = 'refresh-1', session = SESSION) => ({
  json: { accessToken: access, refreshToken: refresh, session },
});
