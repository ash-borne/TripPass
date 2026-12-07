const DAY = 24 * 60 * 60 * 1000;

// Turn "2027-03-14" or a full ISO string into midnight UTC of that day,
// so stays and rentals are counted in whole days
export function toDay(value: string | Date): Date {
  const d = new Date(value);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
  );
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY);
}

// Whole days from start to end (end exclusive): 14th -> 16th = 2
export function daysBetween(start: Date, end: Date): number {
  return Math.round((toDay(end).getTime() - toDay(start).getTime()) / DAY);
}
