import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

// Query for GET /events/:id/vehicles, e.g. ?seats=4&withDriver=true
export class VehiclesQueryDto {
  // Default: the event's first day
  @IsOptional()
  @IsDateString()
  startDate?: string;

  // Default: the day after the event ends
  @IsOptional()
  @IsDateString()
  endDate?: string;

  // Only cars with at least this many seats
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(14)
  seats: number = 1;

  // Price the cars with a driver (where offered)
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  withDriver: boolean = false;
}
