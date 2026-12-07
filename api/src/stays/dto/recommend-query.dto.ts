import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import type { SortMode } from '../ranking';

// Query for GET /events/:id/stays, e.g. ?guests=2&sort=price
export class RecommendQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(8)
  guests: number = 1;

  // Default: the event's first day
  @IsOptional()
  @IsDateString()
  checkIn?: string;

  // Default: the day after the event ends
  @IsOptional()
  @IsDateString()
  checkOut?: string;

  @IsOptional()
  @IsIn(['best', 'distance', 'price'])
  sort: SortMode = 'best';
}
