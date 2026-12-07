import { BadRequestException } from '@nestjs/common';
import { addDays, daysBetween, toDay } from './dates';

// Shared by stays (nights) and car rentals (days)
export const MAX_NIGHTS = 14;
// How far before the event starts / after it ends a stay or rental may reach
export const DAYS_AROUND_EVENT = 3;

interface EventDates {
  startDate: Date;
  endDate: Date;
}

// Default: from the event's first day to the morning after its last day
export function defaultTripDates(event: EventDates) {
  return {
    checkIn: toDay(event.startDate),
    checkOut: addDays(toDay(event.endDate), 1),
  };
}

// Checks requested trip dates (a stay or a rental) and returns them with
// the number of nights.
// Throws 400 with a clear message when something is wrong.
export function checkTripDates(
  event: EventDates,
  checkInText: string | Date,
  checkOutText: string | Date,
  today: Date = new Date(),
) {
  const checkIn = toDay(checkInText);
  const checkOut = toDay(checkOutText);
  const nights = daysBetween(checkIn, checkOut);

  if (nights < 1) {
    throw new BadRequestException(
      'The end date must be at least one day after the start date',
    );
  }
  if (nights > MAX_NIGHTS) {
    throw new BadRequestException(
      `Bookings can be at most ${MAX_NIGHTS} days long`,
    );
  }
  if (checkIn < toDay(today)) {
    throw new BadRequestException('The start date cannot be in the past');
  }
  const earliest = addDays(toDay(event.startDate), -DAYS_AROUND_EVENT);
  const latest = addDays(toDay(event.endDate), 1 + DAYS_AROUND_EVENT);
  if (checkIn < earliest || checkOut > latest) {
    throw new BadRequestException(
      `Dates must be within ${DAYS_AROUND_EVENT} days of the event`,
    );
  }
  return { checkIn, checkOut, nights };
}
