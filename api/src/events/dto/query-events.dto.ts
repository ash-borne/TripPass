import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { EventCategory } from '../../generated/prisma/client';

// Query string for GET /events, e.g. ?q=jazz&city=Nairobi&from=2027-01-01
export class QueryEventsDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  city?: string;

  @IsOptional()
  @IsEnum(EventCategory)
  category?: EventCategory;

  // Events still running on or after this date (defaults to today)
  @IsOptional()
  @IsDateString()
  from?: string;

  // Events starting on or before this date
  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize: number = 12;
}
