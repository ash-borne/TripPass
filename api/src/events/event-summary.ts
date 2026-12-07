import { Event } from '../generated/prisma/client';

// Add this to a findMany so withFromPrice can work out the cheapest ticket
export const ticketPrices = {
  ticketTypes: { select: { price: true } },
} as const;

// Swap the ticket list for the cheapest price, shown as "From KES ..." on cards.
// null when no tickets are on sale yet.
export function withFromPrice<T extends Event>(
  event: T & { ticketTypes: { price: number }[] },
) {
  const { ticketTypes, ...rest } = event;
  return {
    ...rest,
    fromPrice: ticketTypes.length
      ? Math.min(...ticketTypes.map((t) => t.price))
      : null,
  };
}
