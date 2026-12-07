import { IsDateString, IsInt, Max, Min } from 'class-validator';

export class CreateStayBookingDto {
  @IsInt()
  @Min(1)
  roomId: number;

  // The event this stay is for (the user must hold a ticket for it)
  @IsInt()
  @Min(1)
  eventId: number;

  @IsDateString()
  checkIn: string;

  @IsDateString()
  checkOut: string;

  @IsInt()
  @Min(1)
  @Max(8)
  guests: number;
}
