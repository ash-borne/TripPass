import { IsBoolean, IsDateString, IsInt, Min } from 'class-validator';

export class CreateRentalDto {
  @IsInt()
  @Min(1)
  vehicleId: number;

  // The event this rental is for (the user must hold a ticket for it)
  @IsInt()
  @Min(1)
  eventId: number;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsBoolean()
  withDriver: boolean;
}
