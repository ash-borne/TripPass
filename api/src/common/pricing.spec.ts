import { lineTotal } from './pricing';

describe('lineTotal', () => {
  it('multiplies the unit price by the count', () => {
    expect(lineTotal(2500, 3)).toBe(7500);
    expect(lineTotal(0, 2)).toBe(0); // free tickets
  });

  it('rejects a count below 1 or a fraction', () => {
    expect(() => lineTotal(1000, 0)).toThrow(RangeError);
    expect(() => lineTotal(1000, 1.5)).toThrow(RangeError);
  });

  it('rejects a negative or fractional price', () => {
    expect(() => lineTotal(-1, 1)).toThrow(RangeError);
    expect(() => lineTotal(99.5, 1)).toThrow(RangeError);
  });
});
