import { useState } from 'react';

import { isEmail, isPersonName, type TeamMember, type TeamRole } from '@/core';
import { useRepositories } from '@/shared/di/repositories-context';
import { useAction, useStaff, useTeam } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import {
  AppText,
  Avatar,
  Button,
  Card,
  ChipGroup,
  ErrorText,
  ListRow,
  NoteCard,
  QueryState,
  StatusPill,
  TextField,
} from '@/shared/ui';

import { AdminLayout } from '../components/admin-layout';

interface Issued {
  email: string;
  password: string;
}

/** Where team logins come from: the owner adds an email and a role. */
export function TeamScreen() {
  const members = useTeam();
  const [issued, setIssued] = useState<Issued | null>(null);
  const s = strings.admin;

  return (
    <AdminLayout title={s.team} subtitle={s.teamSubtitle}>
      {issued && (
        <>
          {/* Credentials are case-sensitive: never put them in an uppercase heading. */}
          <Card highlighted>
            <AppText variant="bodyStrong" selectable>
              {issued.email}
            </AppText>
            <AppText variant="title" selectable>
              {s.temporary(issued.password)}
            </AppText>
          </Card>
          <NoteCard>{s.temporaryHint}</NoteCard>
        </>
      )}
      <InviteForm onIssued={setIssued} />
      <QueryState query={members}>
        {(list) => (
          <>
            {list.map((member) => (
              <MemberCard key={member.userId} member={member} onIssued={setIssued} />
            ))}
          </>
        )}
      </QueryState>
    </AdminLayout>
  );
}

function InviteForm({ onIssued }: { onIssued: (issued: Issued) => void }) {
  const { team } = useRepositories();
  const action = useAction();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamRole>('staff');
  const [chair, setChair] = useState('');
  const [percent, setPercent] = useState('40');
  const s = strings.admin;
  const staffReady = role !== 'staff' || (Number(chair) >= 1 && percent !== '');

  return (
    <Card>
      <AppText variant="title">{s.invite}</AppText>
      <TextField label={s.name} value={name} onChangeText={setName} />
      <TextField
        label={s.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
      />
      <ChipGroup<TeamRole>
        selected={[role]}
        onToggle={setRole}
        options={[
          { value: 'staff', label: strings.roles.staff },
          { value: 'reception', label: strings.roles.reception },
        ]}
      />
      {role === 'staff' && (
        <>
          <TextField
            label={s.chair}
            keyboardType="number-pad"
            value={chair}
            onChangeText={setChair}
          />
          <TextField
            label={s.commission}
            keyboardType="number-pad"
            value={percent}
            onChangeText={setPercent}
          />
        </>
      )}
      <ErrorText
        error={action.error}
        message={action.error?.code === 'conflict' ? s.emailTaken : undefined}
      />
      <Button
        label={s.create}
        loading={action.pending}
        disabled={!isPersonName(name) || !isEmail(email) || !staffReady}
        onPress={() =>
          void action.run(
            () =>
              team.invite({
                name,
                email,
                role,
                chair: Number(chair),
                commissionPercent: Number(percent),
              }),
            ({ temporaryPassword }) => {
              onIssued({ email: email.trim().toLowerCase(), password: temporaryPassword });
              setName('');
              setEmail('');
              setChair('');
            },
          )
        }
      />
    </Card>
  );
}

function MemberCard({
  member,
  onIssued,
}: {
  member: TeamMember;
  onIssued: (issued: Issued) => void;
}) {
  const { team } = useRepositories();
  const staff = useStaff();
  const action = useAction();
  const [open, setOpen] = useState(false);
  const [percent, setPercent] = useState<string | null>(null);
  const stylist = staff.data?.find((m) => m.id === member.staffId);
  const s = strings.admin;
  const percentValue = percent ?? String(stylist?.commissionPercent ?? '');

  return (
    <Card highlighted={open}>
      <ListRow
        onPress={() => setOpen(!open)}
        leading={<Avatar name={member.name} />}
        title={`${member.name} · ${strings.roles[member.role]}`}
        subtitle={member.email}
        trailing={
          <StatusPill
            tone={!member.active ? 'neutral' : member.invitePending ? 'warning' : 'success'}
            label={!member.active ? s.inactive : member.invitePending ? s.pending : s.active}
          />
        }
      />
      {open && (
        <>
          {member.staffId && (
            <>
              <TextField
                label={s.commission}
                keyboardType="number-pad"
                value={percentValue}
                onChangeText={setPercent}
              />
              <Button
                variant="secondary"
                label={s.saveCommission}
                disabled={percentValue === ''}
                onPress={() =>
                  void action.run(() => team.setCommission(member.staffId!, Number(percentValue)))
                }
              />
            </>
          )}
          <Button
            variant="secondary"
            label={s.reset}
            onPress={() =>
              void action.run(
                () => team.resetPassword(member.userId),
                ({ temporaryPassword }) =>
                  onIssued({ email: member.email, password: temporaryPassword }),
              )
            }
          />
          <Button
            variant={member.active ? 'danger' : 'secondary'}
            label={member.active ? s.deactivate : s.activate}
            loading={action.pending}
            onPress={() => void action.run(() => team.setActive(member.userId, !member.active))}
          />
          <ErrorText error={action.error} />
        </>
      )}
    </Card>
  );
}
