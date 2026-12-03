import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { normalizePhone, PHONE_PATTERN } from '../common/phone.js';

const Phone = () => (target: object, key: string) => {
  Transform(({ value }) => normalizePhone(value))(target, key);
  IsString()(target, key);
  Matches(PHONE_PATTERN, {
    message: 'phone must be a Pakistani mobile number',
  })(target, key);
};

export class PhoneDto {
  @Phone()
  phone!: string;
}

export class SignUpDto extends PhoneDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name!: string;
}

export class VerifyOtpDto extends PhoneDto {
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code!: string;
}

export class LoginDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}

export class RefreshDto {
  @IsString()
  @MinLength(20)
  @MaxLength(200)
  refreshToken!: string;
}

export class PasswordDto {
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;
}
