import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from './orders.service';

const FUTURE = new Date('2099-06-01');
const PAST = new Date('2000-01-01');

const customer: AuthUser = { id: 7, email: 'c@test', role: 'CUSTOMER' };
const otherCustomer: AuthUser = { id: 8, email: 'o@test', role: 'CUSTOMER' };
const admin: AuthUser = { id: 1, email: 'a@test', role: 'ADMIN' };

function vipTicket(overrides: Record<string, unknown> = {}) {
  return {
    id: 3,
    eventId: 2,
    name: 'VIP',
    price: 5000,
    quantity: 3,
    sold: 0,
    event: { id: 2, startDate: FUTURE, endDate: FUTURE },
    ...overrides,
  };
}

// Prisma replaced by jest mocks. $transaction(callback) runs the callback
// with the same mock, like a real interactive transaction would.
function makePrisma() {
  const prisma = {
    ticketType: { findUnique: jest.fn(), update: jest.fn() },
    ticketOrder: {
      create: jest.fn((args: { data: object }) => ({ id: 100, ...args.data })),
      findUnique: jest.fn(),
      update: jest.fn((args: { data: object }) => ({ id: 100, ...args.data })),
    },
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation((cb: (tx: unknown) => unknown) =>
    Promise.resolve(cb(prisma)),
  );
  return prisma;
}

describe('OrdersService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: OrdersService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new OrdersService(prisma as unknown as PrismaService);
  });

  describe('create', () => {
    it('saves the price at the time of buying and the total', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(vipTicket());
      prisma.ticketType.update.mockResolvedValue({ quantity: 3, sold: 2 });

      const order = await service.create(customer.id, {
        ticketTypeId: 3,
        quantity: 2,
      });

      expect(prisma.ticketType.update).toHaveBeenCalledWith({
        where: { id: 3 },
        data: { sold: { increment: 2 } },
      });
      expect(order).toMatchObject({
        userId: 7,
        eventId: 2,
        quantity: 2,
        unitPrice: 5000,
        total: 10000,
      });
    });

    it('refuses to oversell and says how many are left', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(vipTicket({ sold: 2 }));
      // After adding 2, sold would be 4 of 3
      prisma.ticketType.update.mockResolvedValue({ quantity: 3, sold: 4 });

      await expect(
        service.create(customer.id, { ticketTypeId: 3, quantity: 2 }),
      ).rejects.toThrow('Only 1 VIP ticket left');
      expect(prisma.ticketOrder.create).not.toHaveBeenCalled();
    });

    it('says "sold out" when none are left', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(vipTicket({ sold: 3 }));
      prisma.ticketType.update.mockResolvedValue({ quantity: 3, sold: 4 });

      await expect(
        service.create(customer.id, { ticketTypeId: 3, quantity: 1 }),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects an unknown ticket type', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(null);
      await expect(
        service.create(customer.id, { ticketTypeId: 99, quantity: 1 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects tickets for an event that has ended', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(
        vipTicket({ event: { id: 2, startDate: PAST, endDate: PAST } }),
      );
      await expect(
        service.create(customer.id, { ticketTypeId: 3, quantity: 1 }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('cancel', () => {
    const order = {
      id: 100,
      userId: customer.id,
      ticketTypeId: 3,
      quantity: 2,
      status: 'CONFIRMED',
      event: { startDate: FUTURE },
    };

    it('lets the buyer cancel and puts the tickets back on sale', async () => {
      prisma.ticketOrder.findUnique.mockResolvedValue(order);

      await service.cancel(100, customer);

      expect(prisma.ticketType.update).toHaveBeenCalledWith({
        where: { id: 3 },
        data: { sold: { decrement: 2 } },
      });
      expect(prisma.ticketOrder.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'CANCELLED' } }),
      );
    });

    it("stops a customer cancelling someone else's order", async () => {
      prisma.ticketOrder.findUnique.mockResolvedValue(order);
      await expect(service.cancel(100, otherCustomer)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.ticketType.update).not.toHaveBeenCalled();
    });

    it('lets an admin cancel any order', async () => {
      prisma.ticketOrder.findUnique.mockResolvedValue(order);
      await expect(service.cancel(100, admin)).resolves.toBeDefined();
    });

    it('will not cancel twice', async () => {
      prisma.ticketOrder.findUnique.mockResolvedValue({
        ...order,
        status: 'CANCELLED',
      });
      await expect(service.cancel(100, customer)).rejects.toThrow(
        'already cancelled',
      );
    });

    it('will not cancel once the event has started', async () => {
      prisma.ticketOrder.findUnique.mockResolvedValue({
        ...order,
        event: { startDate: PAST },
      });
      await expect(service.cancel(100, customer)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
