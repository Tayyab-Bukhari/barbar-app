import { useState } from 'react';

import {
  addDays,
  type Booking,
  dayKey,
  dayParts,
  formatDay,
  formatPKR,
  formatTime,
  pickServices,
  totalPrice,
} from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction, useSalon, useServices, useSlots, useStaff, useToday } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { shareOnWhatsApp } from '@/shared/lib/whatsapp';
import {
  AppText,
  Button,
  ChipGroup,
  EmptyState,
  ErrorText,
  InverseCard,
  QueryState,
  Screen,
  Section,
  toggle,
} from '@/shared/ui';

const ANY = 'any';
const DAYS_AHEAD = 5;

export function BookingScreen() {
  const today = useToday();
  const services = useServices();
  const staff = useStaff();
  const salon = useSalon();
  const { bookings } = useRepositories();
  const action = useAction();

  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [staffId, setStaffId] = useState(ANY);
  const [day, setDay] = useState(today);
  const [time, setTime] = useState<string | null>(null);
  const [booked, setBooked] = useState<Booking | null>(null);
  const slots = useSlots(day, serviceIds, staffId === ANY ? null : staffId);
  const s = strings.booking;

  /** Any change to the request invalidates the chosen time and the last confirmation. */
  const change = (apply: () => void) => {
    apply();
    setTime(null);
    setBooked(null);
    action.clearError();
  };

  const chosenSlot = slots.data?.find(
    (slot) => slot.available && slot.startsAt.toISOString() === time,
  );

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles.customer}`}
      title={s.title}
      subtitle={s.subtitle}
    >
      <QueryState query={services} second={staff}>
        {(allServices, allStaff) => {
          const chosen = pickServices(allServices, serviceIds);
          const stylistName = allStaff.find((m) => m.id === staffId)?.name ?? strings.common.anyone;
          return (
            <>
              <Section title={s.services}>
                <ChipGroup
                  columns={2}
                  selected={serviceIds}
                  onToggle={(id) => change(() => setServiceIds(toggle(serviceIds, id)))}
                  options={allServices
                    .filter((item) => item.active)
                    .map((item) => ({
                      value: item.id,
                      label: item.name,
                      detail: formatPKR(item.price),
                    }))}
                />
              </Section>
              <Section title={s.stylist}>
                <ChipGroup
                  selected={[staffId]}
                  onToggle={(id) => change(() => setStaffId(id))}
                  options={[
                    { value: ANY, label: strings.common.anyone },
                    ...allStaff
                      .filter((m) => m.active)
                      .map((m) => ({ value: m.id, label: m.name })),
                  ]}
                />
              </Section>
              <Section title={s.day}>
                <ChipGroup
                  selected={[day]}
                  onToggle={(value) => change(() => setDay(value))}
                  options={Array.from({ length: DAYS_AHEAD }, (_, index) => {
                    const value = addDays(today, index);
                    const parts = dayParts(value);
                    return {
                      value,
                      label: index === 0 ? strings.common.today : parts.weekday,
                      detail: String(parts.dayOfMonth),
                    };
                  })}
                />
              </Section>
              <Section title={s.time}>
                {serviceIds.length === 0 ? (
                  <AppText color="textMuted">{s.chooseService}</AppText>
                ) : (
                  <QueryState query={slots}>
                    {(list) =>
                      list.some((slot) => slot.available) ? (
                        <ChipGroup
                          columns={3}
                          selected={time ? [time] : []}
                          onToggle={(value) => {
                            setTime(value);
                            setBooked(null);
                          }}
                          options={list.map((slot) => ({
                            value: slot.startsAt.toISOString(),
                            label: formatTime(slot.startsAt),
                            disabled: !slot.available,
                          }))}
                        />
                      ) : (
                        <EmptyState title={s.noSlots} />
                      )
                    }
                  </QueryState>
                )}
              </Section>

              {chosen.length > 0 && (
                <AppText variant="bodyStrong">
                  {[
                    chosen.map((item) => item.name).join(' + '),
                    stylistName,
                    chosenSlot && formatTime(chosenSlot.startsAt),
                    formatPKR(totalPrice(chosen)),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
              )}
              <ErrorText error={action.error} />
              {booked ? (
                <>
                  <InverseCard
                    value={`#${booked.token}`}
                    title={s.booked(booked.token, formatTime(booked.startsAt))}
                    caption={formatDay(dayKey(booked.startsAt))}
                  />
                  <Button
                    variant="secondary"
                    label={s.share}
                    onPress={() =>
                      void shareOnWhatsApp(
                        s.shareText(
                          salon.data?.name ?? strings.appName,
                          booked.token,
                          formatTime(booked.startsAt),
                          formatDay(dayKey(booked.startsAt)),
                        ),
                      )
                    }
                  />
                </>
              ) : (
                <Button
                  label={s.confirm}
                  loading={action.pending}
                  disabled={!chosenSlot}
                  onPress={() => {
                    if (!chosenSlot) return;
                    void action.run(
                      () =>
                        bookings.create({
                          serviceIds,
                          staffId: staffId === ANY ? null : staffId,
                          startsAt: chosenSlot.startsAt,
                        }),
                      (booking) => {
                        setBooked(booking);
                        setTime(null);
                      },
                    );
                  }}
                />
              )}
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}
