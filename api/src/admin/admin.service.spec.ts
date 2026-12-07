import { PrismaService } from '../prisma/prisma.service';
import { AdminService } from './admin.service';

function makePrisma(sums: { tickets?: number | null } = {}) {
  return {
    event: { count: jest.fn().mockResolvedValue(8) },
    ticketOrder: {
      aggregate: jest.fn().mockResolvedValue({
        _sum: {
          quantity: 5,
          total: sums.tickets === undefined ? 12000 : sums.tickets,
        },
      }),
    },
    stayBooking: {
      aggregate: jest.fn().mockResolvedValue({ _sum: { total: 7600 } }),
      count: jest.fn().mockResolvedValue(2),
    },
    rentalBooking: {
      aggregate: jest.fn().mockResolvedValue({ _sum: { total: 41440 } }),
      count: jest.fn().mockResolvedValue(1),
    },
  };
}

describe('AdminService.summary', () => {
  it('adds up sales and pending requests', async () => {
    const service = new AdminService(makePrisma() as unknown as PrismaService);
    await expect(service.summary()).resolves.toEqual({
      upcomingEvents: 8,
      ticketsSold: 5,
      pendingRequests: 3,
      sales: { tickets: 12000, stays: 7600, rentals: 41440, total: 61040 },
    });
  });

  it('treats "no sales yet" (null sums) as 0', async () => {
    const prisma = makePrisma({ tickets: null });
    const service = new AdminService(prisma as unknown as PrismaService);
    const result = await service.summary();
    expect(result.sales.tickets).toBe(0);
    expect(result.sales.total).toBe(7600 + 41440);
  });

  it('only counts events that have not finished', async () => {
    const prisma = makePrisma();
    const service = new AdminService(prisma as unknown as PrismaService);
    await service.summary(new Date('2027-01-15T18:30:00Z'));
    expect(prisma.event.count).toHaveBeenCalledWith({
      where: { endDate: { gte: new Date('2027-01-15') } },
    });
  });
});
