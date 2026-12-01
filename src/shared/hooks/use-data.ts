import { useQuery } from '@tanstack/react-query';

import { type DayKey, dayKey, type PhoneNumber } from '@/core';
import { useNow, useRepositories } from '@/shared/di/repositories-context';

/** Query hooks shared by features. Keys start with the data they read. */
export function useSession() {
  const { auth } = useRepositories();
  return useQuery({ queryKey: ['session'], queryFn: () => auth.currentSession() });
}

export function useSalon() {
  const { salon } = useRepositories();
  return useQuery({ queryKey: ['salon'], queryFn: () => salon.getSalon() });
}

export function useServices() {
  const { salon } = useRepositories();
  return useQuery({ queryKey: ['services'], queryFn: () => salon.listServices() });
}

export function useStaff() {
  const { salon } = useRepositories();
  return useQuery({ queryKey: ['staff'], queryFn: () => salon.listStaff() });
}

export function useToday(): DayKey {
  return dayKey(useNow()());
}

export function useDayBookings(day: DayKey) {
  const { bookings } = useRepositories();
  return useQuery({ queryKey: ['bookings', day], queryFn: () => bookings.listByDay(day) });
}

export function useSlots(day: DayKey, serviceIds: readonly string[], staffId: string | null) {
  const { bookings } = useRepositories();
  return useQuery({
    queryKey: ['slots', day, serviceIds, staffId],
    queryFn: () => bookings.listSlots(day, serviceIds, staffId),
    enabled: serviceIds.length > 0,
  });
}

export function useQueue() {
  const { bookings } = useRepositories();
  // Polling covers wait estimates that change with time; changes also arrive by subscription.
  return useQuery({
    queryKey: ['queue'],
    queryFn: () => bookings.listQueue(),
    refetchInterval: 30_000,
  });
}

export function useBills(from: DayKey, to: DayKey) {
  const { bills } = useRepositories();
  return useQuery({ queryKey: ['bills', from, to], queryFn: () => bills.listBetween(from, to) });
}

export function useCustomerBills(customerId: string | null) {
  const { bills } = useRepositories();
  return useQuery({
    queryKey: ['bills', 'customer', customerId],
    queryFn: () => bills.listForCustomer(customerId ?? ''),
    enabled: customerId !== null,
  });
}

export function useCustomers() {
  const { customers } = useRepositories();
  return useQuery({ queryKey: ['customers'], queryFn: () => customers.list() });
}

export function useCustomer(customerId: string | null) {
  const { customers } = useRepositories();
  return useQuery({
    queryKey: ['customers', customerId],
    queryFn: () => customers.get(customerId ?? ''),
    enabled: customerId !== null,
  });
}

export function useCustomerByPhone(phone: PhoneNumber | null) {
  const { customers } = useRepositories();
  return useQuery({
    queryKey: ['customers', 'phone', phone],
    queryFn: () => customers.findByPhone(phone!),
    enabled: phone !== null,
  });
}

export function useTeam() {
  const { team } = useRepositories();
  return useQuery({ queryKey: ['team'], queryFn: () => team.list() });
}
