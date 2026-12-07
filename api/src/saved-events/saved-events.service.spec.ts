import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SavedEventsService } from './saved-events.service';

function makePrisma() {
  return {
    event: { findUnique: jest.fn(), findMany: jest.fn() },
    savedEvent: {
      findMany: jest.fn().mockResolvedValue([]),
      upsert: jest.fn(),
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    },
  };
}

describe('SavedEventsService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: SavedEventsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new SavedEventsService(prisma as unknown as PrismaService);
  });

  it('saves with an upsert, so saving twice does not fail', async () => {
    prisma.event.findUnique.mockResolvedValue({ id: 4 });
    await service.save(7, 4);
    await service.save(7, 4);
    expect(prisma.savedEvent.upsert).toHaveBeenCalledTimes(2);
    expect(prisma.savedEvent.upsert).toHaveBeenCalledWith({
      where: { userId_eventId: { userId: 7, eventId: 4 } },
      update: {},
      create: { userId: 7, eventId: 4 },
    });
  });

  it('cannot save an event that does not exist', async () => {
    prisma.event.findUnique.mockResolvedValue(null);
    await expect(service.save(7, 99)).rejects.toThrow(NotFoundException);
    expect(prisma.savedEvent.upsert).not.toHaveBeenCalled();
  });

  it('only removes from the given user list', async () => {
    await service.remove(7, 4);
    expect(prisma.savedEvent.deleteMany).toHaveBeenCalledWith({
      where: { userId: 7, eventId: 4 },
    });
  });

  it('merges guest saves, skipping duplicates and deleted events', async () => {
    // Guest saved 1, 2, 2 and 99; event 99 no longer exists
    prisma.event.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);

    await service.merge(7, [1, 2, 2, 99]);

    expect(prisma.event.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: [1, 2, 99] } } }),
    );
    expect(prisma.savedEvent.createMany).toHaveBeenCalledWith({
      data: [
        { userId: 7, eventId: 1 },
        { userId: 7, eventId: 2 },
      ],
      skipDuplicates: true,
    });
  });

  it('returns saved events with their cheapest ticket price', async () => {
    const savedAt = new Date();
    prisma.savedEvent.findMany.mockResolvedValue([
      {
        createdAt: savedAt,
        event: {
          id: 4,
          title: 'Jazz',
          ticketTypes: [{ price: 5000 }, { price: 1500 }],
        },
      },
    ]);
    const [item] = await service.findAll(7);
    expect(item).toEqual({ id: 4, title: 'Jazz', fromPrice: 1500, savedAt });
  });
});
