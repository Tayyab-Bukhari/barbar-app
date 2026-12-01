import {
  type Booking,
  formatPKR,
  formatTime,
  pickServices,
  serviceNames,
  sum,
  totalPrice,
} from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import {
  useAction,
  useCustomer,
  useDayBookings,
  useServices,
  useSession,
  useStaff,
  useToday,
} from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import {
  AppText,
  Avatar,
  Button,
  Card,
  EmptyState,
  ErrorText,
  ListRow,
  NoteCard,
  ProgressBar,
  QueryState,
  Screen,
  StatusPill,
} from '@/shared/ui';

export function StaffDayScreen() {
  const today = useToday();
  const day = useDayBookings(today);
  const services = useServices();
  const staff = useStaff();
  const session = useSession();
  const s = strings.staffDay;
  const me = staff.data?.find((m) => m.id === session.data?.staffId);

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.staff}`}
      title={s.title}
      subtitle={me && `${me.name} · ${strings.common.chair(me.chair)}`}
    >
      <QueryState query={day} second={services}>
        {(list, allServices) => {
          const mine = list.filter((b) => b.status !== 'cancelled' && b.status !== 'no-show');
          if (mine.length === 0) return <EmptyState title={s.empty} />;
          const done = mine.filter((b) => b.status === 'done');
          const work = sum(done.map((b) => totalPrice(pickServices(allServices, b.serviceIds))));
          const current = mine.find((b) => b.status === 'in-progress');
          const next = mine.find((b) => b.status === 'upcoming');
          const active = current ?? next;
          return (
            <>
              <Card>
                <ListRow title={s.summary(mine.length)} trailing={s.work(formatPKR(work))} />
                <ProgressBar value={done.length / mine.length} label={s.summary(mine.length)} />
              </Card>
              {active && (
                <ActiveCard
                  key={active.id}
                  booking={active}
                  label={current ? s.now : s.next}
                  details={serviceNames(allServices, active.serviceIds)}
                />
              )}
              <Card>
                {mine
                  .filter((b) => b !== active)
                  .map((b) => (
                    <ListRow
                      key={b.id}
                      leading={<Avatar name={b.customerName} />}
                      title={b.customerName}
                      subtitle={`${formatTime(b.startsAt)} · ${serviceNames(allServices, b.serviceIds)}`}
                      trailing={
                        b.status === 'done' ? (
                          <StatusPill tone="success" label={strings.status.done} />
                        ) : b === next ? (
                          <StatusPill tone="warning" label={s.next} />
                        ) : undefined
                      }
                    />
                  ))}
              </Card>
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}

/** The customer in the chair, or the next one, with last time's note. */
function ActiveCard({
  booking,
  label,
  details,
}: {
  booking: Booking;
  label: string;
  details: string;
}) {
  const customer = useCustomer(booking.customerId);
  const { bookings } = useRepositories();
  const action = useAction();
  const running = booking.status === 'in-progress';
  const s = strings.staffDay;

  return (
    <Card highlighted>
      <ListRow
        leading={<Avatar name={booking.customerName} />}
        title={booking.customerName}
        subtitle={`${formatTime(booking.startsAt)} · ${details}`}
        trailing={
          <AppText variant="overline" color="primary">
            {label}
          </AppText>
        }
      />
      {customer.data?.note ? <NoteCard>{s.lastNote(customer.data.note)}</NoteCard> : null}
      <ErrorText error={action.error} />
      <Button
        label={running ? s.finish : s.start}
        loading={action.pending}
        onPress={() =>
          void action.run(() => bookings.setStatus(booking.id, running ? 'done' : 'in-progress'))
        }
      />
    </Card>
  );
}
