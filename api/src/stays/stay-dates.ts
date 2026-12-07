import { BadRequestException } from '@nestjs/common';
import { addDays, daysBetween, toDay } from '../common/dates';

export const MAX_NIGHTS = 14;
// How far before the event starts / after it ends a stay may reach
export const DAYS_AROUND_EVENT = 3;

interface EventDates {
  startDate: Date;
  endDate: Date;
}

// Default stay: arrive on the first day, leave the morning after the last day
export function defaultStayDates(event: EventDates) {
  return {
    checkIn: toDay(event.startDate),
    checkOut: addDays(toDay(event.endDate), 1),
  };
}

// Checks a requested stay and returns the dates and number of nights.
// Throws 400 with a clear message when something is wrong.
export function checkStayDates(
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
      'Check-out must be at least one day after check-in',
    );
  }
  if (nights > MAX_NIGHTS) {
    throw new BadRequestException(`A stay can be at most ${MAX_NIGHTS} nights`);
  }
  if (checkIn < toDay(today)) {
    throw new BadRequestException('Check-in cannot be in the past');
  }
  const earliest = addDays(toDay(event.startDate), -DAYS_AROUND_EVENT);
  const latest = addDays(toDay(event.endDate), 1 + DAYS_AROUND_EVENT);
  if (checkIn < earliest || checkOut > latest) {
    throw new BadRequestException(
      `Stays must be within ${DAYS_AROUND_EVENT} days of the event`,
    );
  }
  return { checkIn, checkOut, nights };
}
