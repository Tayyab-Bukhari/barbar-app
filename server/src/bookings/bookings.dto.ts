import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

import { normalizePhone, PHONE_PATTERN } from '../common/phone.js';
import {
  API_STATUSES,
  type ApiBookingStatus,
} from '../common/booking-status.js';
import { DAY_KEY_PATTERN } from '../common/salon-time.js';

export class DayQuery {
  @Matches(DAY_KEY_PATTERN, { message: 'day must look like 2026-12-02' })
  day!: string;
}

export class SlotsQuery extends DayQuery {
  /** Comma separated service ids. */
  @Transform(({ value }) =>
    typeof value === 'string' ? value.split(',').filter(Boolean) : value,
  )
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsUUID('all', { each: true })
  serviceIds!: string[];

  @IsOptional()
  @IsUUID()
  staffId?: string;
}

export class CreateBookingDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviceIds!: string[];

  /** `null` means any stylist. */
  @IsOptional()
  @IsUUID()
  staffId?: string | null;

  @IsISO8601()
  startsAt!: string;
}

export class WalkInDto {
  @Transform(({ value }) => normalizePhone(value))
  @IsString()
  @Matches(PHONE_PATTERN, {
    message: 'phone must be a Pakistani mobile number',
  })
  phone!: string;

  /** Needed only for a customer we have not seen before. */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  name?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviceIds!: string[];

  @IsUUID()
  staffId!: string;
}

export class StatusDto {
  @IsIn(API_STATUSES)
  status!: ApiBookingStatus;
}
