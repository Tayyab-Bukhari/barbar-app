import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class InviteDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsIn(['reception', 'staff'])
  role!: 'reception' | 'staff';

  /** Used for `staff` only. */
  @IsInt()
  @Min(0)
  @Max(99)
  chair!: number;

  @IsInt()
  @Min(0)
  @Max(100)
  commissionPercent!: number;
}

export class ActiveDto {
  @IsBoolean()
  active!: boolean;
}

export class CommissionDto {
  @IsInt()
  @Min(0)
  @Max(100)
  percent!: number;
}
