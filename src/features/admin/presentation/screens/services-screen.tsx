import { useState } from 'react';

import { formatPKR, fromRupees, type Service } from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction, useServices } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import {
  AppText,
  Button,
  Card,
  ErrorText,
  ListRow,
  QueryState,
  StatusPill,
  TextField,
} from '@/shared/ui';

import { AdminLayout } from '../components/admin-layout';

/** `null` closed, `'new'` adding, otherwise the service being edited. */
type Editing = Service | 'new' | null;

export function ServicesScreen() {
  const services = useServices();
  const [editing, setEditing] = useState<Editing>(null);
  const s = strings.admin;

  return (
    <AdminLayout title={s.services} subtitle={s.servicesSubtitle}>
      {editing ? (
        <ServiceForm
          key={editing === 'new' ? 'new' : editing.id}
          service={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : (
        <Button label={s.addService} onPress={() => setEditing('new')} />
      )}
      <QueryState query={services}>
        {(list) => (
          <Card>
            {list.map((service) => (
              <ListRow
                key={service.id}
                onPress={() => setEditing(service)}
                title={`${service.name} · ${formatPKR(service.price)}`}
                subtitle={`${service.durationMinutes} ${strings.common.min}`}
                trailing={
                  <StatusPill
                    tone={service.active ? 'primary' : 'neutral'}
                    label={service.active ? s.edit : s.inactive}
                  />
                }
              />
            ))}
          </Card>
        )}
      </QueryState>
    </AdminLayout>
  );
}

function ServiceForm({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const { salon } = useRepositories();
  const action = useAction();
  const [name, setName] = useState(service?.name ?? '');
  const [price, setPrice] = useState(service ? String(service.price / 100) : '');
  const [duration, setDuration] = useState(String(service?.durationMinutes ?? 30));
  const [reminder, setReminder] = useState(String(service?.reminderAfterDays ?? ''));
  const s = strings.admin;
  const digits = (set: (v: string) => void) => (v: string) => set(v.replace(/\D/g, ''));
  const valid = name.trim().length >= 2 && Number(price) > 0 && Number(duration) > 0;

  const save = (active: boolean) =>
    void action.run(
      () =>
        salon.saveService({
          id: service?.id ?? null,
          name,
          price: fromRupees(Number(price)),
          durationMinutes: Number(duration),
          reminderAfterDays: Number(reminder) > 0 ? Number(reminder) : null,
          active,
        }),
      onClose,
    );

  return (
    <Card highlighted>
      <AppText variant="title">{service ? s.editService : s.addService}</AppText>
      <TextField label={s.serviceName} value={name} onChangeText={setName} />
      <TextField
        label={s.price}
        keyboardType="number-pad"
        value={price}
        onChangeText={digits(setPrice)}
      />
      <TextField
        label={s.duration}
        keyboardType="number-pad"
        value={duration}
        onChangeText={digits(setDuration)}
      />
      <TextField
        label={s.reminder}
        keyboardType="number-pad"
        value={reminder}
        onChangeText={digits(setReminder)}
      />
      <ErrorText error={action.error} />
      <Button
        label={strings.common.save}
        loading={action.pending}
        disabled={!valid}
        onPress={() => save(service?.active ?? true)}
      />
      {service && (
        <Button
          variant={service.active ? 'danger' : 'secondary'}
          label={service.active ? s.hide : s.show}
          disabled={!valid}
          onPress={() => save(!service.active)}
        />
      )}
      <Button variant="secondary" label={strings.common.cancel} onPress={onClose} />
    </Card>
  );
}
