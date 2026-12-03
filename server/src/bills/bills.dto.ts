import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

import { DAY_KEY_PATTERN } from '../common/salon-time.js';

export class RangeQuery {
  @Matches(DAY_KEY_PATTERN, { message: 'from must look like 2026-12-02' })
  from!: string;

  @Matches(DAY_KEY_PATTERN, { message: 'to must look like 2026-12-02' })
  to!: string;
}

export class PaymentDto {
  @IsUUID()
  bookingId!: string;

  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  extraServiceIds!: string[];

  @IsIn(['cash', 'jazzcash', 'easypaisa'])
  method!: 'cash' | 'jazzcash' | 'easypaisa';

  /** The wallet transaction ID. Required for JazzCash and Easypaisa, ignored for cash. */
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @MaxLength(40)
  transactionId?: string | null;
}
