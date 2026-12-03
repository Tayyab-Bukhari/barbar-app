import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class SalonDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name!: string;

  @IsInt()
  @Min(0)
  @Max(1439)
  openMinutes!: number;

  @IsInt()
  @Min(1)
  @Max(1440)
  closeMinutes!: number;

  @IsString()
  @MaxLength(60)
  merchantTitle!: string;

  @IsString()
  @MaxLength(40)
  jazzCashTill!: string;

  @IsString()
  @MaxLength(40)
  easypaisaTill!: string;
}

export class ServiceDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name!: string;

  /** Integer paisa. */
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  price!: number;

  @IsInt()
  @Min(5)
  @Max(480)
  durationMinutes!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  reminderAfterDays?: number | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
