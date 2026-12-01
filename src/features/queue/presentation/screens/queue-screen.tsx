import { StyleSheet, View } from 'react-native';

import { serviceNames } from '@/core';
import { useNow } from '@/shared/di/repositories-context';
import { useQueue, useServices, useSession, useStaff } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { spacing } from '@/shared/theme';
import {
  AppText,
  Card,
  EmptyState,
  HeroCard,
  ListRow,
  NoteCard,
  ProgressBar,
  QueryState,
  Screen,
  Section,
  StatusPill,
} from '@/shared/ui';

import { findMyPosition, remainingMinutes } from '../../domain/usecases/queue-position';

export function QueueScreen() {
  const queue = useQueue();
  const services = useServices();
  const staff = useStaff();
  const session = useSession();
  const now = useNow();
  const s = strings.queue;
  const role = session.data?.role ?? 'customer';

  return (
    <Screen
      overline={`${strings.appName} · ${strings.roles[role]}`}
      title={s.title}
      subtitle={s.subtitle}
    >
      <QueryState query={queue} second={services} third={staff}>
        {(entries, allServices, allStaff) => {
          const mine = findMyPosition(entries, now());
          const serving = entries.filter((entry) => entry.status === 'in-progress');
          return (
            <>
              {mine ? (
                <HeroCard
                  label={mine.entry.status === 'in-progress' ? s.yourTurn : s.ahead}
                  value={`${mine.ahead} ${s.people}`}
                  aside={`~${mine.waitMinutes} ${strings.common.min}`}
                  caption={s.myToken(
                    mine.entry.token,
                    serviceNames(allServices, mine.entry.serviceIds),
                  )}
                />
              ) : (
                <EmptyState title={entries.length === 0 ? s.empty : s.notQueued} />
              )}
              {serving.length > 0 && (
                <Section title={s.nowServing}>
                  <View style={styles.chairs}>
                    {serving.map((entry) => {
                      const member = allStaff.find((m) => m.id === entry.staffId);
                      const done = 1 - remainingMinutes(entry, now()) / entry.durationMinutes;
                      return (
                        <Card key={entry.token} style={styles.chair}>
                          <AppText variant="bodyStrong">{member?.name}</AppText>
                          <AppText variant="caption" color="textMuted">
                            {member && strings.common.chair(member.chair)}
                          </AppText>
                          <AppText variant="caption">
                            #{entry.token} · {serviceNames(allServices, entry.serviceIds)}
                          </AppText>
                          <ProgressBar value={done} label={`#${entry.token}`} />
                        </Card>
                      );
                    })}
                  </View>
                </Section>
              )}
              {entries.length > 0 && (
                <Card>
                  {entries.map((entry) => (
                    <ListRow
                      key={entry.token}
                      leading={
                        <AppText
                          variant="bodyStrong"
                          color={entry.isMine ? 'primary' : 'textMuted'}
                        >
                          #{entry.token}
                        </AppText>
                      }
                      title={entry.isMine ? s.you : entry.displayName}
                      trailing={
                        <StatusPill
                          tone={
                            entry.isMine
                              ? 'accent'
                              : entry.status === 'in-progress'
                                ? 'primary'
                                : 'neutral'
                          }
                          label={
                            entry.isMine
                              ? s.yourNumber
                              : entry.status === 'in-progress'
                                ? strings.status['in-progress']
                                : s.waiting
                          }
                        />
                      }
                    />
                  ))}
                </Card>
              )}
              {mine && <NoteCard>{s.alertNote}</NoteCard>}
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chairs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chair: { flexBasis: '47%', flexGrow: 1 },
});
