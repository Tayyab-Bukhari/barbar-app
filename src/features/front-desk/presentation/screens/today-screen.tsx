import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatDay, formatTime, serviceNames } from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction, useDayBookings, useServices, useStaff, useToday } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import {
  AppText,
  BookingStatusPill,
  Button,
  Card,
  EmptyState,
  ErrorText,
  ListRow,
  QueryState,
  Screen,
  StatTile,
  StatusPill,
} from '@/shared/ui';

import { busyStaffIds, summariseDay } from '../../domain/usecases/day-summary';

export function TodayScreen() {
  const today = useToday();
  const dayBookings = useDayBookings(today);
  const services = useServices();
  const staff = useStaff();
  const { bookings } = useRepositories();
  const action = useAction();
  const [openId, setOpenId] = useState<string | null>(null);
  const s = strings.frontDesk;

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.reception}`}
      title={s.title}
      subtitle={s.subtitle(formatDay(today))}
    >
      <QueryState query={dayBookings} second={services} third={staff}>
        {(list, allServices, allStaff) => {
          const summary = summariseDay(list);
          const busy = busyStaffIds(list);
          return (
            <>
              <View style={styles.row}>
                <StatTile value={String(summary.total)} label={s.customers} />
                <StatTile value={String(summary.booked)} label={s.booked} />
                <StatTile value={String(summary.walkIn)} label={s.walkIn} />
              </View>
              <View style={styles.row}>
                {allStaff
                  .filter((m) => m.active)
                  .map((member) => (
                    <Card key={member.id} style={styles.stylist}>
                      <AppText variant="bodyStrong">{member.name}</AppText>
                      <StatusPill
                        label={busy.has(member.id) ? s.busy : s.free}
                        tone={busy.has(member.id) ? 'accent' : 'success'}
                      />
                    </Card>
                  ))}
              </View>
              <ErrorText error={action.error} />
              {list.length === 0 ? (
                <EmptyState title={s.empty} />
              ) : (
                list.map((booking) => {
                  const open = openId === booking.id;
                  const actionable =
                    booking.status === 'upcoming' || booking.status === 'in-progress';
                  const move = (status: 'in-progress' | 'done' | 'no-show' | 'cancelled') =>
                    void action.run(() => bookings.setStatus(booking.id, status));
                  return (
                    <Card key={booking.id} highlighted={open}>
                      <ListRow
                        onPress={actionable ? () => setOpenId(open ? null : booking.id) : undefined}
                        leading={
                          <AppText variant="bodyStrong">{formatTime(booking.startsAt)}</AppText>
                        }
                        title={booking.customerName}
                        subtitle={`${serviceNames(allServices, booking.serviceIds)} · ${
                          allStaff.find((m) => m.id === booking.staffId)?.name ?? ''
                        }`}
                        trailing={<BookingStatusPill status={booking.status} />}
                      />
                      {open && booking.status === 'upcoming' && (
                        <>
                          <Button
                            label={s.start}
                            loading={action.pending}
                            onPress={() => move('in-progress')}
                          />
                          <Button
                            variant="secondary"
                            label={s.noShow}
                            onPress={() => move('no-show')}
                          />
                          <Button
                            variant="danger"
                            label={s.cancel}
                            onPress={() => move('cancelled')}
                          />
                        </>
                      )}
                      {open && booking.status === 'in-progress' && (
                        <Button
                          label={s.finish}
                          loading={action.pending}
                          onPress={() => move('done')}
                        />
                      )}
                    </Card>
                  );
                })
              )}
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stylist: { flexBasis: '22%', flexGrow: 1, padding: spacing.md },
});
