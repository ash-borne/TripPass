// Price calculations, kept in one place so they can be unit tested.
// All amounts are whole Kenyan shillings (KES).

export const MAX_TICKETS_PER_ORDER = 10;

// unit price x how many (tickets, nights or days)
export function lineTotal(unitPrice: number, count: number): number {
  if (!Number.isInteger(unitPrice) || unitPrice < 0) {
    throw new RangeError('unitPrice must be a whole number of KES, 0 or more');
  }
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError('count must be a whole number, 1 or more');
  }
  return unitPrice * count;
}

// Car rentals of this many days or more get a discount on the car's daily rate
export const LONG_RENTAL_DAYS = 7;
export const LONG_RENTAL_DISCOUNT = 0.1; // 10%

export interface RentalPrice {
  carTotal: number;
  discount: number;
  driverTotal: number;
  total: number;
}

// Price of a car rental, broken down so the client can show each line.
// The discount applies to the car only, not to the driver's fee.
export function rentalPrice(
  pricePerDay: number,
  days: number,
  driverPricePerDay: number | null,
  withDriver: boolean,
): RentalPrice {
  if (withDriver && driverPricePerDay === null) {
    throw new RangeError('This car is self-drive only');
  }
  const carTotal = lineTotal(pricePerDay, days);
  const discount =
    days >= LONG_RENTAL_DAYS ? Math.round(carTotal * LONG_RENTAL_DISCOUNT) : 0;
  const driverTotal =
    withDriver && driverPricePerDay !== null
      ? lineTotal(driverPricePerDay, days)
      : 0;
  return {
    carTotal,
    discount,
    driverTotal,
    total: carTotal - discount + driverTotal,
  };
}
