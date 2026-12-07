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
