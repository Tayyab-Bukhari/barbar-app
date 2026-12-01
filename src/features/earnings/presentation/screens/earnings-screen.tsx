import { StyleSheet, View } from 'react-native';

import { addDays, dayParts, formatDay, formatPKR } from '@/core';
import { useBills, useToday } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import {
  AppText,
  BarChart,
  Card,
  EmptyState,
  HeroCard,
  ListRow,
  ProgressBar,
  QueryState,
  Screen,
  StatTile,
} from '@/shared/ui';

import { dailyEarnings, dailyTotals } from '../../domain/usecases/earnings';

export function EarningsScreen() {
  const today = useToday();
  const bills = useBills(addDays(today, -6), today);
  const s = strings.earnings;

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.owner}`}
      title={s.title}
      subtitle={`${formatDay(today)} · ${s.subtitle}`}
    >
      <QueryState query={bills}>
        {(list) => {
          const day = dailyEarnings(list, today);
          const week = dailyTotals(list, today);
          const best = week.reduce((a, b) => (b.total > a.total ? b : a));
          const top = day.byService[0]?.amount ?? 1;
          return (
            <>
              <HeroCard
                label={s.todayTotal}
                value={formatPKR(day.total)}
                aside={s.customers(day.customers)}
                caption={(['cash', 'jazzcash', 'easypaisa'] as const)
                  .map((m) => `${strings.payment[m]} ${formatPKR(day.methods[m])}`)
                  .join(' · ')}
              />
              <View style={styles.row}>
                <StatTile value={String(day.customers)} label={s.customersLabel} />
                <StatTile value={String(day.booked)} label={strings.frontDesk.booked} />
                <StatTile value={String(day.walkIn)} label={strings.frontDesk.walkIn} />
              </View>
              <Card>
                <AppText variant="title">{s.byService}</AppText>
                {day.byService.length === 0 && <EmptyState title={s.empty} />}
                {day.byService.map((service) => (
                  <View key={service.id}>
                    <ListRow title={service.name} trailing={formatPKR(service.amount)} />
                    <ProgressBar value={service.amount / top} label={service.name} />
                  </View>
                ))}
              </Card>
              <Card>
                <AppText variant="title">{s.week}</AppText>
                {best.total > 0 && (
                  <AppText variant="caption" color="textMuted">
                    {s.best(dayParts(best.day).weekday)}
                  </AppText>
                )}
                <BarChart
                  bars={week.map((item) => ({
                    key: item.day,
                    label: dayParts(item.day).weekday,
                    value: item.total,
                    description: `${formatDay(item.day)}: ${formatPKR(item.total)}`,
                  }))}
                />
              </Card>
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: spacing.sm } });
