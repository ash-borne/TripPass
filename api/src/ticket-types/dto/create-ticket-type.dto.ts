import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateTicketTypeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  // Whole KES; 0 for a free ticket
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  price: number;

  @IsInt()
  @Min(1)
  @Max(100_000)
  quantity: number;
}
