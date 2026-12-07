import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import type { AuthUser } from '../auth/auth-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { StaysService } from './stays.service';

// Event at KICC, Nairobi, far in the future so date checks pass
const event = {
  id: 2,
  title: 'Dev Summit',
  venue: 'KICC',
  city: 'Nairobi',
  latitude: -1.2884,
  longitude: 36.8233,
  startDate: new Date('2099-04-20'),
  endDate: new Date('2099-04-21'),
};
const nearbyHotel = {
  id: 1,
  name: 'City Hotel',
  latitude: -1.286,
  longitude: 36.82,
};
const room = {
  id: 10,
  name: 'Double',
  capacity: 2,
  pricePerNight: 9500,
  accommodation: nearbyHotel,
};
const booking = {
  roomId: 10,
  eventId: 2,
  checkIn: '2099-04-20',
  checkOut: '2099-04-22',
  guests: 2,
};
const guest: AuthUser = { id: 7, email: 'g@test', role: 'CUSTOMER' };

function makePrisma() {
  const prisma = {
    event: { findUnique: jest.fn().mockResolvedValue(event) },
    room: { findUnique: jest.fn().mockResolvedValue(room) },
    accommodation: { findMany: jest.fn() },
    ticketOrder: { findFirst: jest.fn().mockResolvedValue({ id: 1 }) },
    stayBooking: {
      findFirst: jest.fn().mockResolvedValue(null),
      findUnique: jest.fn(),
      create: jest.fn((args: { data: object }) => ({ id: 99, ...args.data })),
      update: jest.fn((args: { data: object }) => ({ id: 99, ...args.data })),
    },
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation((cb: (tx: unknown) => unknown) =>
    Promise.resolve(cb(prisma)),
  );
  return prisma;
}

describe('StaysService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: StaysService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new StaysService(prisma as unknown as PrismaService);
  });

  describe('recommend', () => {
    it('skips booked rooms, too-small rooms and far places, and ranks the rest', async () => {
      prisma.accommodation.findMany.mockResolvedValue([
        {
          ...nearbyHotel,
          // Cheapest room is booked, so the next one is offered
          rooms: [
            {
              id: 1,
              name: 'Single',
              capacity: 2,
              pricePerNight: 5000,
              stayBookings: [{ id: 5 }],
            },
            {
              id: 2,
              name: 'Double',
              capacity: 2,
              pricePerNight: 9500,
              stayBookings: [],
            },
          ],
        },
        {
          id: 2,
          name: 'Fully booked inn',
          latitude: -1.29,
          longitude: 36.82,
          rooms: [
            {
              id: 3,
              name: 'Room',
              capacity: 2,
              pricePerNight: 3000,
              stayBookings: [{ id: 6 }],
            },
          ],
        },
        {
          // In the corner of the square search box, but about 47 km away
          id: 3,
          name: 'Too far lodge',
          latitude: -1.59,
          longitude: 37.12,
          rooms: [
            {
              id: 4,
              name: 'Room',
              capacity: 2,
              pricePerNight: 1000,
              stayBookings: [],
            },
          ],
        },
      ]);

      const result = await service.recommend(2, { guests: 2, sort: 'best' });

      expect(result.nights).toBe(2);
      expect(result.results).toHaveLength(1);
      expect(result.results[0]).toMatchObject({
        accommodation: { name: 'City Hotel' },
        room: { id: 2, name: 'Double' },
        total: 19000,
        badges: ['Top pick', 'Closest', 'Best value'],
      });
      // Only rooms big enough for the group were asked for
      const [query] = prisma.accommodation.findMany.mock.calls[0] as [
        { include: { rooms: { where: unknown } } },
      ];
      expect(query.include.rooms.where).toEqual({ capacity: { gte: 2 } });
    });
  });

  describe('book', () => {
    it('books 2 nights at the nightly rate, as PENDING', async () => {
      const result = await service.book(guest.id, booking);
      expect(result).toMatchObject({ userId: 7, nights: 2, total: 19000 });
      expect(prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        expect.objectContaining({
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        }),
      );
    });

    it('needs a confirmed ticket for the event first', async () => {
      prisma.ticketOrder.findFirst.mockResolvedValue(null);
      await expect(service.book(guest.id, booking)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.stayBooking.create).not.toHaveBeenCalled();
    });

    it('rejects more guests than the room sleeps', async () => {
      await expect(
        service.book(guest.id, { ...booking, guests: 3 }),
      ).rejects.toThrow('sleeps at most 2 guests');
    });

    it('refuses a room that is already booked for some of the nights', async () => {
      prisma.stayBooking.findFirst.mockResolvedValue({ id: 50 });
      await expect(service.book(guest.id, booking)).rejects.toThrow(
        ConflictException,
      );
      // The clash check looks for overlapping, still-active bookings
      expect(prisma.stayBooking.findFirst).toHaveBeenCalledWith({
        where: {
          roomId: 10,
          status: { in: ['PENDING', 'CONFIRMED'] },
          checkIn: { lt: new Date('2099-04-22') },
          checkOut: { gt: new Date('2099-04-20') },
        },
      });
      expect(prisma.stayBooking.create).not.toHaveBeenCalled();
    });

    it('turns a serialization failure into a friendly 409', async () => {
      prisma.$transaction.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('conflict', {
          code: 'P2034',
          clientVersion: 'test',
        }),
      );
      await expect(service.book(guest.id, booking)).rejects.toThrow(
        'Someone else just booked this room',
      );
    });
  });

  describe('approve and cancel', () => {
    const pending = {
      id: 99,
      userId: guest.id,
      status: 'PENDING',
      checkIn: new Date('2099-04-20'),
    };

    it('approves a pending booking', async () => {
      prisma.stayBooking.findUnique.mockResolvedValue(pending);
      await service.approve(99);
      expect(prisma.stayBooking.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'CONFIRMED' } }),
      );
    });

    it('will not approve a cancelled booking', async () => {
      prisma.stayBooking.findUnique.mockResolvedValue({
        ...pending,
        status: 'CANCELLED',
      });
      await expect(service.approve(99)).rejects.toThrow(BadRequestException);
    });

    it("stops a customer cancelling someone else's stay", async () => {
      prisma.stayBooking.findUnique.mockResolvedValue({
        ...pending,
        userId: 8,
      });
      await expect(service.cancel(99, guest)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('lets the guest cancel before check-in', async () => {
      prisma.stayBooking.findUnique.mockResolvedValue(pending);
      await service.cancel(99, guest);
      expect(prisma.stayBooking.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'CANCELLED' } }),
      );
    });
  });
});
