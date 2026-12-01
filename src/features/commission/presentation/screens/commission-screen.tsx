import { useState } from 'react';

import { addDays, formatPKR } from '@/core';
import { useBills, useSalon, useStaff, useToday } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { shareOnWhatsApp } from '@/shared/lib/whatsapp';
import {
  Avatar,
  Button,
  Card,
  InverseCard,
  ListRow,
  QueryState,
  Screen,
  SegmentedControl,
} from '@/shared/ui';

import { commissionReport, type Range, RANGE_DAYS } from '../../domain/usecases/commission-report';

const RANGES = Object.keys(RANGE_DAYS) as Range[];

export function CommissionScreen() {
  const today = useToday();
  const [range, setRange] = useState<Range>('day');
  const bills = useBills(addDays(today, 1 - RANGE_DAYS[range]), today);
  const staff = useStaff();
  const salon = useSalon();
  const s = strings.commission;

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.owner}`}
      title={s.title}
      subtitle={s.subtitle}
    >
      <SegmentedControl
        value={range}
        onChange={setRange}
        options={RANGES.map((value) => ({ value, label: s.ranges[value] }))}
      />
      <QueryState query={bills} second={staff}>
        {(list, members) => {
          const report = commissionReport(list, members);
          const statement = [
            s.statement(salon.data?.name ?? strings.appName, s.ranges[range]),
            ...report.lines.map((l) => `${l.name}: ${formatPKR(l.amount)}`),
            `${s.total}: ${formatPKR(report.total)}`,
          ].join('\n');
          return (
            <>
              <Card>
                {report.lines.map((line) => (
                  <ListRow
                    key={line.staffId}
                    leading={<Avatar name={line.name} />}
                    title={`${line.name} · ${line.percent}%`}
                    subtitle={s.line(line.customers, formatPKR(line.work))}
                    trailing={formatPKR(line.amount)}
                  />
                ))}
              </Card>
              <InverseCard value={formatPKR(report.total)} title={s.total} />
              <Button label={s.send} onPress={() => void shareOnWhatsApp(statement)} />
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}
