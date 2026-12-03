import { createHttpClient } from '../http';
import { authReply, fakeServer, memoryTokens } from '@/test/fake-server';

const BASE = 'http://api.test/api/v1';

function setup(routes: Parameters<typeof fakeServer>[0], stored: string | null = 'refresh-0') {
  const server = fakeServer(routes);
  const storage = memoryTokens(stored);
  const signedOut = jest.fn();
  const http = createHttpClient({
    baseUrl: BASE,
    storage,
    fetchImpl: server.fetchImpl,
    onSignedOut: signedOut,
  });
  return { ...server, storage, signedOut, http };
}

describe('http client', () => {
  it('signs in again from the stored refresh token before the first call', async () => {
    const { http, calls, storage } = setup({
      'POST /auth/refresh': authReply('access-1', 'refresh-1'),
      'GET /services': { json: [] },
    });

    await http.request('GET', '/services');

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'POST /auth/refresh',
      'GET /services',
    ]);
    expect(calls[0]!.body).toEqual({ refreshToken: 'refresh-0' });
    expect(calls[1]!.headers.Authorization).toBe('Bearer access-1');
    expect(storage.value()).toBe('refresh-1');
  });

  it('renews once and retries when the access token has expired', async () => {
    let first = true;
    const { http, calls } = setup({
      'POST /auth/refresh': authReply('access-2', 'refresh-2'),
      'GET /services': () => {
        if (first) {
          first = false;
          return { status: 401, json: { message: 'Unauthorized' } };
        }
        return { json: [{ ok: true }] };
      },
    });
    await http.setTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });

    await expect(http.request('GET', '/services')).resolves.toEqual([{ ok: true }]);
    expect(calls.map((c) => c.headers.Authorization)).toEqual([
      'Bearer access-1',
      undefined,
      'Bearer access-2',
    ]);
  });

  it('shares one renewal between simultaneous calls', async () => {
    let renewals = 0;
    const { http } = setup({
      'POST /auth/refresh': () => {
        renewals += 1;
        return authReply('access-1', 'refresh-1');
      },
      'GET /a': { json: 1 },
      'GET /b': { json: 2 },
      'GET /c': { json: 3 },
    });

    await expect(
      Promise.all([
        http.request('GET', '/a'),
        http.request('GET', '/b'),
        http.request('GET', '/c'),
      ]),
    ).resolves.toEqual([1, 2, 3]);
    expect(renewals).toBe(1);
  });

  it('signs out when the session cannot be renewed', async () => {
    const { http, storage, signedOut } = setup({ 'POST /auth/refresh': { status: 401 } });

    await expect(http.request('GET', '/services')).rejects.toMatchObject({ code: 'unauthorized' });
    expect(storage.value()).toBeNull();
    expect(signedOut).toHaveBeenCalledTimes(1);
    await expect(http.hasCredentials()).resolves.toBe(false);
  });

  it('is unauthorized without any credentials, and sends nothing', async () => {
    const { http, calls } = setup({}, null);

    await expect(http.request('GET', '/services')).rejects.toMatchObject({ code: 'unauthorized' });
    expect(calls).toEqual([]);
  });

  it('keeps the session when renewing fails for a network reason', async () => {
    const { http, storage, signedOut } = setup({ 'POST /auth/refresh': new Error('offline') });

    await expect(http.request('GET', '/services')).rejects.toMatchObject({ code: 'network' });
    expect(storage.value()).toBe('refresh-0');
    expect(signedOut).not.toHaveBeenCalled();
  });

  it('sends public requests without a token and without trying to renew', async () => {
    const { http, calls } = setup({
      'POST /auth/team/login': { status: 401, json: { message: 'Wrong email or password' } },
    });
    await http.setTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });

    await expect(
      http.request('POST', '/auth/team/login', { auth: false, body: { email: 'a' } }),
    ).rejects.toMatchObject({
      code: 'unauthorized',
      message: 'Wrong email or password',
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.headers.Authorization).toBeUndefined();
    expect(calls[0]!.headers['Content-Type']).toBe('application/json');
  });

  it.each([
    [400, 'validation'],
    [401, 'unauthorized'],
    [403, 'unauthorized'],
    [404, 'not-found'],
    [409, 'conflict'],
    [429, 'conflict'],
    [500, 'unknown'],
    [503, 'unknown'],
  ])('turns HTTP %i into the "%s" error', async (status, code) => {
    const { http } = setup({ 'GET /x': { status, json: { message: 'Nope' } } });

    // Public request: a 401 here is the final answer, not a reason to renew the session.
    await expect(http.request('GET', '/x', { auth: false })).rejects.toMatchObject({
      code,
      message: 'Nope',
    });
  });

  it('describes validation errors, missing messages and unreadable answers', async () => {
    const { http } = setup({
      'GET /list': { status: 400, json: { message: ['phone must match', 'name is too short'] } },
      'GET /bare': { status: 500 },
      'GET /html': { status: 200, text: '<html>' },
      'GET /empty': { status: 200 },
    });
    await http.setTokens({ accessToken: 'a', refreshToken: 'r' });

    await expect(http.request('GET', '/list')).rejects.toMatchObject({
      message: 'phone must match, name is too short',
    });
    await expect(http.request('GET', '/bare')).rejects.toMatchObject({
      message: 'Request failed (500)',
    });
    await expect(http.request('GET', '/html')).rejects.toMatchObject({ code: 'unknown' });
    await expect(http.request('GET', '/empty')).resolves.toBeNull();
  });

  it('reports a dead network, and builds query strings without empty values', async () => {
    const { http, calls } = setup({ 'GET /q': { json: [] } });
    await http.setTokens({ accessToken: 'a', refreshToken: 'r' });
    await http.request('GET', '/q', {
      query: { day: '2026-12-02', staffId: undefined, phone: '+923001234567' },
    });

    expect(calls[0]!.query).toEqual({ day: '2026-12-02', phone: '+923001234567' });
    const offline = setup({ 'GET /q': new Error('down') });
    await offline.http.setTokens({ accessToken: 'a', refreshToken: 'r' });
    await expect(offline.http.request('GET', '/q')).rejects.toMatchObject({ code: 'network' });
  });
});
