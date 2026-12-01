import { useState } from 'react';

import { type Booking, dayKey, formatDay, parsePakistaniMobile, type PhoneNumber } from '@/core';
import { useNow, useRepositories } from '@/shared/di/repositories-context';
import {
  useAction,
  useCustomerBills,
  useCustomerByPhone,
  useQueue,
  useSalon,
  useServices,
  useStaff,
} from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { shareOnWhatsApp } from '@/shared/lib/whatsapp';
import {
  Avatar,
  Button,
  Card,
  ChipGroup,
  ErrorText,
  InverseCard,
  ListRow,
  QueryState,
  Screen,
  Section,
  StatusPill,
  TextField,
  toggle,
} from '@/shared/ui';

import { earliestFreeStaff } from '../../domain/usecases/earliest-free-staff';

export function WalkInScreen() {
  const services = useServices();
  const staff = useStaff();
  const queue = useQueue();
  const salon = useSalon();
  const now = useNow();
  const { bookings } = useRepositories();
  const action = useAction();

  const [input, setInput] = useState('');
  const [name, setName] = useState('');
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [override, setOverride] = useState<string | null>(null);
  const [added, setAdded] = useState<{ booking: Booking; phone: PhoneNumber } | null>(null);

  const phone = parsePakistaniMobile(input);
  const found = useCustomerByPhone(phone);
  const customer = phone ? (found.data ?? null) : null;
  const history = useCustomerBills(customer?.id ?? null);
  const lastVisit = history.data?.[0];
  const s = strings.walkIn;

  const reset = () => {
    setInput('');
    setName('');
    setServiceIds([]);
    setOverride(null);
    setAdded(null);
  };

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.reception}`}
      title={s.title}
      subtitle={s.subtitle}
    >
      {added ? (
        <>
          <InverseCard
            value={`#${added.booking.token}`}
            title={s.done}
            caption={added.booking.customerName}
          />
          <Button
            label={s.sendLink}
            onPress={() =>
              void shareOnWhatsApp(
                s.shareText(salon.data?.name ?? strings.appName, added.booking.token),
                added.phone,
              )
            }
          />
          <Button variant="secondary" label={s.next} onPress={reset} />
        </>
      ) : (
        <QueryState query={services} second={staff} third={queue}>
          {(allServices, allStaff, entries) => {
            const options = earliestFreeStaff(allStaff, entries, now());
            const pick = options.find((o) => o.member.id === override) ?? options[0];
            const ready =
              phone &&
              pick &&
              serviceIds.length > 0 &&
              found.data !== undefined &&
              (customer !== null || name.trim().length >= 2);
            return (
              <>
                <TextField
                  label={strings.auth.mobile}
                  placeholder={strings.auth.mobilePlaceholder}
                  keyboardType="phone-pad"
                  value={input}
                  onChangeText={(value) => {
                    setInput(value);
                    action.clearError();
                  }}
                  error={
                    input.replace(/\D/g, '').length >= 11 && !phone
                      ? strings.auth.invalidMobile
                      : null
                  }
                />
                {customer && (
                  <Card>
                    <ListRow
                      leading={<Avatar name={customer.name} />}
                      title={customer.name}
                      subtitle={
                        lastVisit &&
                        s.lastVisit(
                          formatDay(dayKey(lastVisit.paidAt)),
                          lastVisit.lines.map((line) => line.name).join(' + '),
                        )
                      }
                      trailing={<StatusPill label={s.returning} tone="success" />}
                    />
                  </Card>
                )}
                {phone && found.data === null && (
                  <TextField
                    label={`${s.newCustomer} · ${s.name}`}
                    value={name}
                    onChangeText={setName}
                  />
                )}
                <Section title={s.service}>
                  <ChipGroup
                    selected={serviceIds}
                    onToggle={(id) => setServiceIds(toggle(serviceIds, id))}
                    options={allServices
                      .filter((x) => x.active)
                      .map((x) => ({ value: x.id, label: x.name }))}
                  />
                </Section>
                {pick && (
                  <Card highlighted>
                    <ListRow
                      leading={<Avatar name={pick.member.name} />}
                      title={`${pick.member.name} · ${strings.common.chair(pick.member.chair)}`}
                      subtitle={override ? s.chooseStylist : s.earliest}
                      trailing={<StatusPill label={s.wait(pick.waitMinutes)} tone="primary" />}
                    />
                  </Card>
                )}
                <Section title={s.chooseStylist}>
                  <ChipGroup
                    selected={pick ? [pick.member.id] : []}
                    onToggle={setOverride}
                    options={options.map((o) => ({
                      value: o.member.id,
                      label: o.member.name,
                      detail: s.wait(o.waitMinutes),
                    }))}
                  />
                </Section>
                <ErrorText error={action.error} />
                <Button
                  label={s.add}
                  loading={action.pending}
                  disabled={!ready}
                  onPress={() => {
                    if (!phone || !pick) return;
                    void action.run(
                      () =>
                        bookings.addWalkIn({
                          phone,
                          name: customer?.name ?? name,
                          serviceIds,
                          staffId: pick.member.id,
                        }),
                      (booking) => setAdded({ booking, phone }),
                    );
                  }}
                />
              </>
            );
          }}
        </QueryState>
      )}
    </Screen>
  );
}
