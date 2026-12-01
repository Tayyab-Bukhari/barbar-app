import { dayKey, parsePakistaniMobile, type Repositories, salonDateTime } from '@/core';
import { DEMO_OTP, DEMO_PASSWORD } from '@/shared/config/demo';
import { createMockRepositories } from '@/shared/data/mock';

/** 3:00 PM in Pakistan, well inside opening hours. */
export const NOW = salonDateTime('2026-03-10', 15 * 60);
export const TODAY = dayKey(NOW);
export const now = () => NOW;

export const phone = (input: string) => parsePakistaniMobile(input)!;

export type Who = 'ahmed' | 'bilal' | 'reception' | 'owner' | 'raza';

export async function signIn(repositories: Repositories, who: Who) {
  const numbers: Partial<Record<Who, string>> = { ahmed: '03001234567', bilal: '03111234567' };
  const number = numbers[who];
  if (!number) {
    return repositories.auth.signInTeam(`${who}@aapkasalon.pk`, DEMO_PASSWORD);
  }
  await repositories.auth.requestOtp(phone(number));
  return repositories.auth.verifyOtp(phone(number), DEMO_OTP);
}

export async function repositoriesFor(who?: Who, clock: () => Date = now) {
  const repositories = createMockRepositories(clock);
  if (who) await signIn(repositories, who);
  return repositories;
}
