import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EventsService } from './events.service';

// Prisma is replaced by plain jest mocks, so no database is needed
function makePrisma() {
  return {
    event: {
      findMany: jest
        .fn<Promise<unknown[]>, [Prisma.EventFindManyArgs]>()
        .mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      findUnique: jest.fn(),
      create: jest.fn((args: { data: unknown }) => args.data),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
}

describe('EventsService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: EventsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new EventsService(prisma as unknown as PrismaService);
  });

  it('searches title, venue and description case-insensitively', async () => {
    await service.findAll({ q: 'jazz', city: 'mombasa', page: 2, pageSize: 5 });

    const args = prisma.event.findMany.mock.calls[0][0];
    const where = args.where!;
    expect(where.OR).toHaveLength(3);
    expect(where.OR![0]).toEqual({
      title: { contains: 'jazz', mode: 'insensitive' },
    });
    expect(where.city).toEqual({ equals: 'mombasa', mode: 'insensitive' });
    expect(args.skip).toBe(5);
    expect(args.take).toBe(5);
  });

  it('hides events that have already ended by default', async () => {
    await service.findAll({ page: 1, pageSize: 12 });
    const { where } = prisma.event.findMany.mock.calls[0][0];
    expect(where?.endDate).toHaveProperty('gte');
  });

  it('returns page counts', async () => {
    prisma.event.count.mockResolvedValue(25);
    const result = await service.findAll({ page: 1, pageSize: 12 });
    expect(result.totalPages).toBe(3);
  });

  it('throws 404 for an unknown event', async () => {
    prisma.event.findUnique.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('rejects an event that ends before it starts', () => {
    expect(() =>
      service.create({
        title: 'Bad dates',
        description: 'x',
        category: 'MUSIC',
        city: 'Nairobi',
        venue: 'KICC',
        latitude: -1.28,
        longitude: 36.82,
        startDate: '2027-05-10',
        endDate: '2027-05-09',
      }),
    ).toThrow(BadRequestException);
    expect(prisma.event.create).not.toHaveBeenCalled();
  });

  it('saves form dates ("2027-06-12") as Dates, which Prisma needs', async () => {
    await service.create({
      title: 'Gig',
      description: 'x',
      category: 'MUSIC',
      city: 'Nairobi',
      venue: 'KICC',
      latitude: -1.28,
      longitude: 36.82,
      startDate: '2027-06-12',
      endDate: '2027-06-13',
    });
    expect(prisma.event.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        startDate: new Date('2027-06-12T00:00:00Z'),
        endDate: new Date('2027-06-13T00:00:00Z'),
      }) as unknown,
    });
  });
});
