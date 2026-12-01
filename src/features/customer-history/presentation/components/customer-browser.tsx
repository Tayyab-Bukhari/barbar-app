import { useState } from 'react';

import { maskPhone } from '@/core';
import { useCustomers } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Avatar, Button, Card, EmptyState, ListRow, QueryState, TextField } from '@/shared/ui';

import { CustomerHistoryView } from './customer-history-view';

/** Searchable customer list that opens one customer's history. */
export function CustomerBrowser() {
  const customers = useCustomers();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  if (selected) {
    return (
      <>
        <Button variant="secondary" label={strings.common.back} onPress={() => setSelected(null)} />
        <CustomerHistoryView customerId={selected} />
      </>
    );
  }

  const term = search.trim().toLowerCase();
  const digits = term.replace(/\D/g, '').replace(/^0/, '');

  return (
    <>
      <TextField label={strings.history.search} value={search} onChangeText={setSearch} />
      <QueryState query={customers}>
        {(list) => {
          const matches = list.filter(
            (c) =>
              c.name.toLowerCase().includes(term) ||
              (digits.length >= 4 && c.phone.includes(digits)),
          );
          return matches.length === 0 ? (
            <EmptyState title={strings.history.empty} />
          ) : (
            <Card>
              {matches.map((c) => (
                <ListRow
                  key={c.id}
                  leading={<Avatar name={c.name} />}
                  title={c.name}
                  subtitle={maskPhone(c.phone)}
                  onPress={() => setSelected(c.id)}
                />
              ))}
            </Card>
          );
        }}
      </QueryState>
    </>
  );
}
