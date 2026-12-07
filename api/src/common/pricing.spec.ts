import { lineTotal, rentalPrice } from './pricing';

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

describe('rentalPrice', () => {
  it('charges days x daily rate for a self-drive car', () => {
    expect(rentalPrice(4000, 3, 2500, false)).toEqual({
      carTotal: 12000,
      discount: 0,
      driverTotal: 0,
      total: 12000,
    });
  });

  it('adds the driver fee for each day', () => {
    expect(rentalPrice(4000, 3, 2500, true).total).toBe(12000 + 7500);
  });

  it('gives 10% off the car (not the driver) from 7 days', () => {
    expect(rentalPrice(4000, 6, 2500, true).discount).toBe(0);
    expect(rentalPrice(4000, 7, 2500, true)).toEqual({
      carTotal: 28000,
      discount: 2800,
      driverTotal: 17500,
      total: 28000 - 2800 + 17500,
    });
  });

  it('rounds the discount to whole shillings', () => {
    expect(rentalPrice(3333, 7, null, false).discount).toBe(2333); // 2333.1
  });

  it('refuses a driver for a self-drive-only car', () => {
    expect(() => rentalPrice(4000, 2, null, true)).toThrow('self-drive only');
  });
});
