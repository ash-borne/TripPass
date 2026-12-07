import {
  IsDateString,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { EventCategory } from '../../generated/prisma/client';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description: string;

  @IsEnum(EventCategory)
  category: EventCategory;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  city: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  venue: string;

  @IsLatitude()
  latitude: number;

  @IsLongitude()
  longitude: number;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsOptional()
  @IsUrl()
  imageUrl?: string;
}
