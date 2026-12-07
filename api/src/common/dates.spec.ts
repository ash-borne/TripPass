import { addDays, daysBetween, toDay } from './dates';

describe('date helpers', () => {
  it('rounds any time to midnight UTC', () => {
    expect(toDay('2027-03-14T18:45:00Z').toISOString()).toBe(
      '2027-03-14T00:00:00.000Z',
    );
  });

  it('counts whole days, end exclusive', () => {
    expect(daysBetween(toDay('2027-03-12'), toDay('2027-03-15'))).toBe(3);
    expect(daysBetween(toDay('2027-03-12'), toDay('2027-03-12'))).toBe(0);
  });

  it('adds days', () => {
    expect(addDays(toDay('2027-02-28'), 1).toISOString()).toBe(
      '2027-03-01T00:00:00.000Z',
    );
  });
});
