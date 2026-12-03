import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength } from 'class-validator';

import { normalizePhone, PHONE_PATTERN } from '../common/phone.js';

export class PhoneQuery {
  @Transform(({ value }) => normalizePhone(value))
  @IsString()
  @Matches(PHONE_PATTERN, {
    message: 'phone must be a Pakistani mobile number',
  })
  phone!: string;
}

export class NoteDto {
  @IsString()
  @MaxLength(500)
  note!: string;
}
