import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { addDays, formatPKR } from '@/core';
import { useBills, useSession, useStaff, useToday } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import { HeroCard, QueryState, Screen, SegmentedControl, StatTile } from '@/shared/ui';

import { commissionReport, type Range, RANGE_DAYS } from '../../domain/usecases/commission-report';

const RANGES = Object.keys(RANGE_DAYS) as Range[];

/** Staff "Kamai" tab: only the signed-in stylist's work (the backend returns nothing else). */
export function MyEarningsScreen() {
  const today = useToday();
  const [range, setRange] = useState<Range>('day');
  const bills = useBills(addDays(today, 1 - RANGE_DAYS[range]), today);
  const staff = useStaff();
  const session = useSession();
  const s = strings.commission;

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.staff}`}
      title={s.mine}
      subtitle={s.mineSubtitle}
    >
      <SegmentedControl
        value={range}
        onChange={setRange}
        options={RANGES.map((value) => ({ value, label: s.ranges[value] }))}
      />
      <QueryState query={bills} second={staff}>
        {(list, members) => {
          const mine = commissionReport(
            list,
            members.filter((m) => m.id === session.data?.staffId),
          ).lines[0];
          if (!mine) return null;
          return (
            <>
              <HeroCard label={s.mine} value={formatPKR(mine.amount)} caption={s.ranges[range]} />
              <View style={styles.row}>
                <StatTile value={String(mine.customers)} label={s.jobs} />
                <StatTile value={`${mine.percent}%`} label={s.rate} />
              </View>
              <View style={styles.row}>
                <StatTile value={formatPKR(mine.work)} label={s.work} />
              </View>
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: spacing.sm } });
