import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { RentalsService } from './rentals.service';

// A 2-day event in Nairobi, far in the future so date checks pass
const event = {
  id: 2,
  title: 'Dev Summit',
  city: 'Nairobi',
  startDate: new Date('2099-04-20'),
  endDate: new Date('2099-04-21'),
};
const axio = {
  id: 5,
  name: 'Toyota Axio',
  city: 'Nairobi',
  seats: 5,
  pricePerDay: 5000,
  driverPricePerDay: 3000,
};
const rental = {
  vehicleId: 5,
  eventId: 2,
  startDate: '2099-04-20',
  endDate: '2099-04-22',
  withDriver: true,
};
const renter: AuthUser = { id: 7, email: 'r@test', role: 'CUSTOMER' };

function makePrisma() {
  const prisma = {
    event: { findUnique: jest.fn().mockResolvedValue(event) },
    vehicle: {
      findUnique: jest.fn().mockResolvedValue(axio),
      findMany: jest.fn(),
    },
    ticketOrder: { findFirst: jest.fn().mockResolvedValue({ id: 1 }) },
    rentalBooking: {
      findFirst: jest.fn().mockResolvedValue(null),
      findUnique: jest.fn(),
      create: jest.fn((args: { data: object }) => ({ id: 30, ...args.data })),
      update: jest.fn((args: { data: object }) => ({ id: 30, ...args.data })),
    },
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation((cb: (tx: unknown) => unknown) =>
    Promise.resolve(cb(prisma)),
  );
  return prisma;
}

describe('RentalsService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: RentalsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new RentalsService(prisma as unknown as PrismaService);
  });

  describe('findForEvent', () => {
    it('prices each car for the event dates and lists booked cars last', async () => {
      prisma.vehicle.findMany.mockResolvedValue([
        { ...axio, id: 1, name: 'Booked car', rentalBookings: [{ id: 9 }] },
        { ...axio, rentalBookings: [] },
      ]);

      const result = await service.findForEvent(2, {
        seats: 4,
        withDriver: false,
      });

      // Default dates: 20 Apr to the morning of 22 Apr = 2 days
      expect(result.days).toBe(2);
      expect(result.items.map((v) => [v.name, v.available])).toEqual([
        ['Toyota Axio', true],
        ['Booked car', false],
      ]);
      expect(result.items[0].price.total).toBe(10000);
    });
  });

  describe('book', () => {
    it('charges days x rate plus the driver, as PENDING', async () => {
      const result = await service.book(renter.id, rental);
      // 2 days x 5,000 + 2 days x 3,000 driver
      expect(result).toMatchObject({ days: 2, withDriver: true, total: 16000 });
    });

    it('needs a confirmed ticket for the event first', async () => {
      prisma.ticketOrder.findFirst.mockResolvedValue(null);
      await expect(service.book(renter.id, rental)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.rentalBooking.create).not.toHaveBeenCalled();
    });

    it('refuses a driver for a self-drive-only car', async () => {
      prisma.vehicle.findUnique.mockResolvedValue({
        ...axio,
        driverPricePerDay: null,
      });
      await expect(service.book(renter.id, rental)).rejects.toThrow(
        'self-drive only',
      );
    });

    it('refuses a car from another city', async () => {
      prisma.vehicle.findUnique.mockResolvedValue({ ...axio, city: 'Mombasa' });
      await expect(service.book(renter.id, rental)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('refuses a car that is already rented for some of the days', async () => {
      prisma.rentalBooking.findFirst.mockResolvedValue({ id: 3 });
      await expect(service.book(renter.id, rental)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.rentalBooking.findFirst).toHaveBeenCalledWith({
        where: {
          vehicleId: 5,
          status: { in: ['PENDING', 'CONFIRMED'] },
          startDate: { lt: new Date('2099-04-22') },
          endDate: { gt: new Date('2099-04-20') },
        },
      });
      expect(prisma.rentalBooking.create).not.toHaveBeenCalled();
    });
  });

  describe('approve and cancel', () => {
    const pending = {
      id: 30,
      userId: renter.id,
      status: 'PENDING',
      startDate: new Date('2099-04-20'),
    };

    it('approves a pending rental', async () => {
      prisma.rentalBooking.findUnique.mockResolvedValue(pending);
      await service.approve(30);
      expect(prisma.rentalBooking.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'CONFIRMED' } }),
      );
    });

    it("stops a customer cancelling someone else's rental", async () => {
      prisma.rentalBooking.findUnique.mockResolvedValue({
        ...pending,
        userId: 8,
      });
      await expect(service.cancel(30, renter)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('will not cancel on or after pick-up day', async () => {
      prisma.rentalBooking.findUnique.mockResolvedValue({
        ...pending,
        startDate: new Date('2000-01-01'),
      });
      await expect(service.cancel(30, renter)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
