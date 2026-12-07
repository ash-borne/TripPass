import { BadRequestException } from '@nestjs/common';
import { checkTripDates, defaultTripDates } from './trip-dates';

// A 3-day event: 12-14 March 2027
const event = {
  startDate: new Date('2027-03-12'),
  endDate: new Date('2027-03-14'),
};
const today = new Date('2027-01-01');

describe('trip dates', () => {
  it('defaults to the first day until the morning after the event', () => {
    const { checkIn, checkOut } = defaultTripDates(event);
    expect(checkIn.toISOString().slice(0, 10)).toBe('2027-03-12');
    expect(checkOut.toISOString().slice(0, 10)).toBe('2027-03-15');
  });

  it('counts nights', () => {
    expect(
      checkTripDates(event, '2027-03-12', '2027-03-15', today).nights,
    ).toBe(3);
  });

  it('allows arriving up to 3 days early and leaving up to 3 days late', () => {
    expect(
      checkTripDates(event, '2027-03-09', '2027-03-18', today).nights,
    ).toBe(9);
    expect(() =>
      checkTripDates(event, '2027-03-08', '2027-03-13', today),
    ).toThrow('within 3 days');
    expect(() =>
      checkTripDates(event, '2027-03-13', '2027-03-19', today),
    ).toThrow('within 3 days');
  });

  it('rejects zero or negative nights', () => {
    expect(() =>
      checkTripDates(event, '2027-03-12', '2027-03-12', today),
    ).toThrow(BadRequestException);
    expect(() =>
      checkTripDates(event, '2027-03-14', '2027-03-12', today),
    ).toThrow(BadRequestException);
  });

  it('rejects a check-in in the past', () => {
    const lateToday = new Date('2027-03-13');
    expect(() =>
      checkTripDates(event, '2027-03-12', '2027-03-15', lateToday),
    ).toThrow('in the past');
  });
});
