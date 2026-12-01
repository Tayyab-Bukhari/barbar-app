import { useState } from 'react';

import { type Customer, dayKey, formatDay, formatPKR } from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction, useCustomer, useCustomerBills, useStaff } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import {
  AppText,
  Avatar,
  Button,
  Card,
  ErrorText,
  ListRow,
  QueryState,
  Section,
  StatusPill,
  TextField,
} from '@/shared/ui';

import { favouriteStaffId, visitInterval } from '../../domain/usecases/visit-stats';

export function CustomerHistoryView({ customerId }: { customerId: string }) {
  const customer = useCustomer(customerId);
  const visits = useCustomerBills(customerId);
  const staff = useStaff();
  const s = strings.history;

  return (
    <QueryState query={customer} second={visits} third={staff}>
      {(person, list, allStaff) => {
        if (!person) return <AppText color="textMuted">{s.empty}</AppText>;
        const nameOf = (id: string | null) => allStaff.find((m) => m.id === id)?.name;
        const interval = visitInterval(list);
        const favourite = nameOf(favouriteStaffId(list));
        return (
          <>
            <Card>
              <ListRow
                leading={<Avatar name={person.name} />}
                title={person.name}
                subtitle={[s.visits(list.length), interval && s.every(interval)]
                  .filter(Boolean)
                  .join(' · ')}
                trailing={
                  favourite ? (
                    <StatusPill tone="primary" label={s.favourite(favourite)} />
                  ) : undefined
                }
              />
            </Card>
            <NoteEditor key={person.id} customer={person} />
            <Section title={s.list}>
              <Card>
                {list.length === 0 && <AppText color="textMuted">{s.noVisits}</AppText>}
                {list.map((visit) => (
                  <ListRow
                    key={visit.id}
                    title={visit.lines.map((line) => line.name).join(' + ')}
                    subtitle={`${formatDay(dayKey(visit.paidAt))} · ${nameOf(visit.staffId) ?? ''}`}
                    trailing={formatPKR(visit.total)}
                  />
                ))}
              </Card>
            </Section>
          </>
        );
      }}
    </QueryState>
  );
}

function NoteEditor({ customer }: { customer: Customer }) {
  const { customers } = useRepositories();
  const action = useAction();
  const [note, setNote] = useState(customer.note);
  const s = strings.history;

  return (
    <>
      <TextField
        label={s.note}
        placeholder={s.notePlaceholder}
        multiline
        value={note}
        onChangeText={setNote}
      />
      <ErrorText error={action.error} />
      {note.trim() !== customer.note && (
        <Button
          variant="secondary"
          label={s.saveNote}
          loading={action.pending}
          onPress={() => void action.run(() => customers.saveNote(customer.id, note))}
        />
      )}
    </>
  );
}
