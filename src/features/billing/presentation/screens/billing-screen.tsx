import { useState } from 'react';

import {
  type Bill,
  type Booking,
  formatPKR,
  type PaymentMethod,
  pickServices,
  type Salon,
  type Service,
  type StaffMember,
  totalPrice,
} from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import {
  useAction,
  useBills,
  useCustomer,
  useDayBookings,
  useSalon,
  useServices,
  useStaff,
  useToday,
} from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { shareOnWhatsApp } from '@/shared/lib/whatsapp';
import {
  Avatar,
  Button,
  Card,
  ChipGroup,
  EmptyState,
  ErrorText,
  InverseCard,
  ListRow,
  NoteCard,
  QueryState,
  Screen,
  Section,
  SegmentedControl,
  StatusPill,
  TextField,
  toggle,
} from '@/shared/ui';

const METHODS: PaymentMethod[] = ['cash', 'jazzcash', 'easypaisa'];

export function BillingScreen() {
  const today = useToday();
  const bookings = useDayBookings(today);
  const bills = useBills(today, today);
  const services = useServices();
  const staff = useStaff();
  const salon = useSalon();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paid, setPaid] = useState<Bill | null>(null);
  const s = strings.billing;

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.reception}`}
      title={s.title}
      subtitle={s.subtitle}
    >
      {paid && salon.data ? (
        <Receipt bill={paid} salon={salon.data} onNext={() => setPaid(null)} />
      ) : (
        <QueryState query={bookings} second={bills} third={services}>
          {(dayBookings, dayBills, allServices) => {
            const unpaid = dayBookings.filter(
              (b) => b.status === 'done' && !dayBills.some((bill) => bill.bookingId === b.id),
            );
            const booking = unpaid.find((b) => b.id === selectedId) ?? unpaid[0];
            if (!booking) return <EmptyState title={s.empty} />;
            return (
              <>
                {unpaid.length > 1 && (
                  <Section title={s.pick}>
                    <ChipGroup
                      selected={[booking.id]}
                      onToggle={setSelectedId}
                      options={unpaid.map((b) => ({
                        value: b.id,
                        label: b.customerName,
                        detail: `#${b.token}`,
                      }))}
                    />
                  </Section>
                )}
                <QueryState query={staff} second={salon}>
                  {(allStaff, salonData) => (
                    // A new key clears extras and the TID when the customer changes.
                    <BillForm
                      key={booking.id}
                      booking={booking}
                      services={allServices}
                      stylist={allStaff.find((m) => m.id === booking.staffId)}
                      salon={salonData}
                      onPaid={setPaid}
                    />
                  )}
                </QueryState>
              </>
            );
          }}
        </QueryState>
      )}
    </Screen>
  );
}

function BillForm({
  booking,
  services,
  stylist,
  salon,
  onPaid,
}: {
  booking: Booking;
  services: readonly Service[];
  stylist: StaffMember | undefined;
  salon: Salon;
  onPaid: (bill: Bill) => void;
}) {
  const { bills } = useRepositories();
  const action = useAction();
  const [extras, setExtras] = useState<string[]>([]);
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [transactionId, setTransactionId] = useState('');
  const lines = pickServices(services, [...booking.serviceIds, ...extras]);
  const total = formatPKR(totalPrice(lines));
  const s = strings.billing;
  const wallet = method !== 'cash';
  const till = (method === 'jazzcash' ? salon.jazzCashTill : salon.easypaisaTill).trim();

  return (
    <>
      <Card>
        <ListRow
          leading={<Avatar name={booking.customerName} />}
          title={booking.customerName}
          subtitle={stylist && `${stylist.name} · ${strings.common.chair(stylist.chair)}`}
          trailing={<StatusPill label={s.finished} tone="success" />}
        />
      </Card>
      <Card>
        {lines.map((line, index) => (
          <ListRow key={`${line.id}-${index}`} title={line.name} trailing={formatPKR(line.price)} />
        ))}
      </Card>
      <Section title={s.extras}>
        <ChipGroup
          selected={extras}
          onToggle={(id) => setExtras(toggle(extras, id))}
          options={services
            .filter((x) => x.active && !booking.serviceIds.includes(x.id))
            .map((x) => ({ value: x.id, label: x.name, detail: formatPKR(x.price) }))}
        />
      </Section>
      <InverseCard value={total} title={strings.common.total} />
      <Section title={s.payment}>
        <SegmentedControl
          value={method}
          onChange={(value) => {
            setMethod(value);
            setTransactionId('');
            action.clearError();
          }}
          options={METHODS.map((value) => ({ value, label: strings.payment[value] }))}
        />
      </Section>
      {wallet && (
        <>
          {till ? (
            <Card>
              <ListRow
                title={s.till(strings.payment[method])}
                subtitle={s.scanHint(salon.merchantTitle || salon.name)}
                trailing={till}
              />
            </Card>
          ) : (
            <NoteCard>{s.noTill(strings.payment[method])}</NoteCard>
          )}
          <TextField
            label={s.transactionId}
            placeholder={s.transactionHint}
            autoCapitalize="characters"
            autoCorrect={false}
            value={transactionId}
            onChangeText={setTransactionId}
          />
          <NoteCard>{s.verifyWarning}</NoteCard>
        </>
      )}
      <ErrorText error={action.error} />
      <Button
        label={s.collect(total)}
        loading={action.pending}
        disabled={wallet && transactionId.trim().length < 6}
        onPress={() =>
          void action.run(
            () =>
              bills.recordPayment({
                bookingId: booking.id,
                extraServiceIds: extras,
                method,
                transactionId: wallet ? transactionId : null,
              }),
            onPaid,
          )
        }
      />
    </>
  );
}

function Receipt({ bill, salon, onNext }: { bill: Bill; salon: Salon; onNext: () => void }) {
  const customer = useCustomer(bill.customerId);
  const s = strings.billing;
  const total = formatPKR(bill.total);
  const lines = bill.lines.map((l) => `${l.name}: ${formatPKR(l.price)}`).join('\n');

  return (
    <>
      <InverseCard
        value={total}
        title={s.paid(total)}
        caption={`${bill.customerName} · ${strings.payment[bill.method]}`}
      />
      <Button
        label={s.sendReceipt}
        disabled={!customer.data}
        onPress={() =>
          void shareOnWhatsApp(
            s.receipt(salon.name, lines, total, strings.payment[bill.method]),
            customer.data?.phone,
          )
        }
      />
      <Button variant="secondary" label={s.next} onPress={onNext} />
    </>
  );
}
