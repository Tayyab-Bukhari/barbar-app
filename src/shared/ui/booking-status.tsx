import type { BookingStatus } from '@/core';
import { strings } from '@/shared/i18n';

import { StatusPill, type Tone } from './data-display';

const TONES: Record<BookingStatus, Tone> = {
  upcoming: 'warning',
  'in-progress': 'primary',
  done: 'success',
  cancelled: 'neutral',
  'no-show': 'neutral',
};

export const BookingStatusPill = ({ status }: { status: BookingStatus }) => (
  <StatusPill label={strings.status[status]} tone={TONES[status]} />
);
