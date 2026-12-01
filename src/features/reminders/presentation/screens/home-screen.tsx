import { useQueries } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { addDays, dayKey, formatDay, formatPKR, formatTime, serviceNames, type Slot } from '@/core';
import { useNow, useRepositories } from '@/shared/di/repositories-context';
import {
  useAction,
  useCustomer,
  useCustomerBills,
  useServices,
  useSession,
  useStaff,
  useToday,
} from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import {
  Button,
  Card,
  ChipGroup,
  EmptyState,
  ErrorText,
  HeroCard,
  InverseCard,
  ListRow,
  NoteCard,
  QueryState,
  Screen,
  Section,
} from '@/shared/ui';

import { getDueReminder, type Reminder } from '../../domain/usecases/due-reminder';

const DAYS_AHEAD = 5;

export function HomeScreen() {
  const router = useRouter();
  const session = useSession();
  const customerId = session.data?.customerId ?? null;
  const visits = useCustomerBills(customerId);
  const services = useServices();
  const today = useToday();
  const now = useNow();
  const { bookings } = useRepositories();
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));
  const upcoming = useQueries({
    queries: days.map((day) => ({
      queryKey: ['bookings', day],
      queryFn: () => bookings.listByDay(day),
    })),
    combine: (results) => ({
      data: results.every((r) => r.data) ? results.flatMap((r) => r.data ?? []) : undefined,
      isError: results.some((r) => r.isError),
      refetch: () => results.forEach((r) => void r.refetch()),
    }),
  });
  const s = strings.home;
  const firstName = session.data?.name.split(' ')[0] ?? '';

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.customer}`}
      title={s.title(firstName)}
      subtitle={s.subtitle}
    >
      <QueryState query={visits} second={services} third={upcoming}>
        {(history, allServices, mine) => {
          const next = mine.find(
            (b) =>
              b.status === 'in-progress' ||
              (b.status === 'upcoming' && (dayKey(b.startsAt) === today || b.startsAt >= now())),
          );
          const reminder = getDueReminder(history, allServices, today, next !== undefined);

          if (next) {
            return (
              <>
                <HeroCard
                  label={s.nextBooking}
                  value={formatTime(next.startsAt)}
                  aside={s.token(next.token)}
                  caption={`${formatDay(dayKey(next.startsAt))} · ${serviceNames(allServices, next.serviceIds)}`}
                />
                <Button label={s.seeQueue} onPress={() => router.push('/customer/queue')} />
              </>
            );
          }
          if (reminder) return <ReminderCard reminder={reminder} name={firstName} />;
          return (
            <>
              <EmptyState title={s.nothingDue} hint={s.nothingDueHint} />
              <Button label={s.bookNow} onPress={() => router.push('/customer/booking')} />
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}

/** Screen 3 of the blueprint: days since the last visit and one-tap rebooking. */
function ReminderCard({ reminder, name }: { reminder: Reminder; name: string }) {
  const { bookings } = useRepositories();
  const { lastVisit, daysSince } = reminder;
  const today = useToday();
  const tomorrow = addDays(today, 1);
  const serviceIds = lastVisit.lines.map((line) => line.serviceId);
  const staff = useStaff();
  const customer = useCustomer(lastVisit.customerId);
  const action = useAction();
  const [time, setTime] = useState<string | null>(null);
  const s = strings.home;
  const stylist = staff.data?.find((m) => m.id === lastVisit.staffId && m.active);
  const staffId = stylist?.id ?? null;

  const quick = useQueries({
    queries: [tomorrow, addDays(today, 2), addDays(today, 3)].map((day) => ({
      queryKey: ['slots', day, serviceIds, staffId],
      queryFn: () => bookings.listSlots(day, serviceIds, staffId),
      enabled: staff.data !== undefined,
    })),
    // One suggestion per day: the first free evening slot, else the first free slot.
    combine: (results) =>
      results.flatMap((result) => {
        const free = result.data?.filter((slot: Slot) => slot.available) ?? [];
        return free.find((slot) => formatTime(slot.startsAt) === '6:30 PM') ?? free[0] ?? [];
      }),
  });
  const slot = quick.find((q) => q.startsAt.toISOString() === time) ?? quick[0];

  return (
    <>
      <NoteCard title={s.reminderTitle(name, daysSince)}>
        {s.reminderBody(stylist?.name ?? strings.common.anyone)}
      </NoteCard>
      <Card>
        <ListRow
          leading={<InverseCard value={String(daysSince)} title={s.days} />}
          title={lastVisit.lines.map((line) => line.name).join(' + ')}
          subtitle={`${s.lastVisit(formatDay(dayKey(lastVisit.paidAt)))} · ${formatPKR(lastVisit.total)}`}
        />
      </Card>
      <Section title={s.quickSlots}>
        <ChipGroup
          columns={3}
          selected={slot ? [slot.startsAt.toISOString()] : []}
          onToggle={setTime}
          options={quick.map((q) => {
            const day = dayKey(q.startsAt);
            return {
              value: q.startsAt.toISOString(),
              label: day === tomorrow ? strings.common.tomorrow : formatDay(day),
              detail: formatTime(q.startsAt),
            };
          })}
        />
      </Section>
      <Card>
        {stylist && <ListRow title={s.sameStylist(stylist.name)} />}
        {customer.data?.note ? <ListRow title={s.sameNote(customer.data.note)} /> : null}
      </Card>
      <ErrorText error={action.error} />
      <Button
        label={s.oneTap}
        loading={action.pending}
        disabled={!slot}
        onPress={() => {
          if (!slot) return;
          void action.run(() => bookings.create({ serviceIds, staffId, startsAt: slot.startsAt }));
        }}
      />
    </>
  );
}
