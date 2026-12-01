import type { Session } from '@/core';

export function homeRoute(session: Session | null) {
  if (!session) return '/login' as const;
  if (session.mustChangePassword) return '/change-password' as const;
  const homes = {
    customer: '/customer/home',
    reception: '/reception/today',
    staff: '/staff/my-day',
    owner: '/owner/earnings',
  } as const;
  return homes[session.role];
}
