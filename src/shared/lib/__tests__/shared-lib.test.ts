import { QueryClient } from '@tanstack/react-query';

import { phone, repositoriesFor, signIn } from '@/test/fixtures';

import { homeRoute } from '../home-route';
import { syncQueryCache } from '../sync-query-cache';
import { whatsAppUrl } from '../whatsapp';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('query cache', () => {
  it('drops the previous user data when the account changes', async () => {
    const repositories = await repositoriesFor();
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const stop = syncQueryCache(repositories, client);

    await signIn(repositories, 'ahmed');
    await flush();
    client.setQueryData(['bookings', 'day'], ['private']);
    await repositories.auth.signOut();
    await flush();

    expect(client.getQueryData(['bookings', 'day'])).toBeUndefined();
    stop();
    client.clear();
  });
});

describe('home route', () => {
  it('sends each account to its own area', async () => {
    const repositories = await repositoriesFor();

    expect(homeRoute(null)).toBe('/login');
    for (const [who, route] of [
      ['ahmed', '/customer/home'],
      ['reception', '/reception/today'],
      ['raza', '/staff/my-day'],
      ['owner', '/owner/earnings'],
    ] as const) {
      const result = await signIn(repositories, who);
      if (!result.ok) throw new Error(result.error.message);
      expect(homeRoute(result.value)).toBe(route);
      expect(homeRoute({ ...result.value, mustChangePassword: true })).toBe('/change-password');
    }
  });
});

describe('WhatsApp link', () => {
  it('encodes the message and the number', () => {
    expect(whatsAppUrl('Token #1', phone('03001234567'))).toBe(
      'https://wa.me/923001234567?text=Token%20%231',
    );
    expect(whatsAppUrl('Hi')).toBe('https://wa.me/?text=Hi');
  });
});
