import { formatMinutes, formatPKR } from '@/core';
import { useSalon, useServices } from '@/shared/hooks';
import { strings } from '@/shared/i18n';
import { Card, ListRow, QueryState, Section } from '@/shared/ui';

export function SalonInfo() {
  const salon = useSalon();
  const services = useServices();
  const s = strings.profile;
  return (
    <QueryState query={salon} second={services}>
      {(data, list) => (
        <>
          <Section title={s.timings}>
            <Card>
              <ListRow
                title={data.name}
                subtitle={`${formatMinutes(data.openMinutes)} – ${formatMinutes(data.closeMinutes)}`}
              />
            </Card>
          </Section>
          <Section title={s.services}>
            <Card>
              {list
                .filter((x) => x.active)
                .map((x) => (
                  <ListRow
                    key={x.id}
                    title={x.name}
                    subtitle={`${x.durationMinutes} ${strings.common.min}`}
                    trailing={formatPKR(x.price)}
                  />
                ))}
            </Card>
          </Section>
        </>
      )}
    </QueryState>
  );
}
