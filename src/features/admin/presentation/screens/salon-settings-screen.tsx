import { useState } from 'react';

import type { Salon } from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction, useSalon } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { AppText, Button, Card, ErrorText, QueryState, TextField } from '@/shared/ui';

import { AdminLayout } from '../components/admin-layout';

export function SalonSettingsScreen() {
  const salon = useSalon();
  return (
    <AdminLayout title={strings.admin.salon} subtitle={strings.admin.salonSubtitle}>
      <QueryState query={salon}>{(data) => <SalonForm salon={data} />}</QueryState>
    </AdminLayout>
  );
}

function SalonForm({ salon }: { salon: Salon }) {
  const repository = useRepositories().salon;
  const action = useAction();
  const [name, setName] = useState(salon.name);
  const [opens, setOpens] = useState(String(salon.openMinutes / 60));
  const [closes, setCloses] = useState(String(salon.closeMinutes / 60));
  const [merchantTitle, setMerchantTitle] = useState(salon.merchantTitle);
  const [jazzCashTill, setJazzCashTill] = useState(salon.jazzCashTill);
  const [easypaisaTill, setEasypaisaTill] = useState(salon.easypaisaTill);
  const [saved, setSaved] = useState(false);
  const s = strings.admin;

  return (
    <Card>
      <TextField label={s.salonName} value={name} onChangeText={setName} />
      <TextField label={s.opens} keyboardType="number-pad" value={opens} onChangeText={setOpens} />
      <TextField
        label={s.closes}
        keyboardType="number-pad"
        value={closes}
        onChangeText={setCloses}
      />
      <TextField label={s.merchantTitle} value={merchantTitle} onChangeText={setMerchantTitle} />
      <TextField
        label={s.jazzCashTill}
        keyboardType="number-pad"
        value={jazzCashTill}
        onChangeText={setJazzCashTill}
      />
      <TextField
        label={s.easypaisaTill}
        keyboardType="number-pad"
        value={easypaisaTill}
        onChangeText={setEasypaisaTill}
      />
      <ErrorText error={action.error} />
      {saved && <AppText color="successText">{strings.common.saved}</AppText>}
      <Button
        label={strings.common.save}
        loading={action.pending}
        onPress={() => {
          setSaved(false);
          void action.run(
            () =>
              repository.saveSalon({
                name: name.trim(),
                openMinutes: Math.round(Number(opens) * 60),
                closeMinutes: Math.round(Number(closes) * 60),
                merchantTitle: merchantTitle.trim(),
                jazzCashTill: jazzCashTill.trim(),
                easypaisaTill: easypaisaTill.trim(),
              }),
            () => setSaved(true),
          );
        }}
      />
    </Card>
  );
}
