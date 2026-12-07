import { Injectable, NotFoundException } from '@nestjs/common';
import { ticketPrices, withFromPrice } from '../events/event-summary';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SavedEventsService {
  constructor(private readonly prisma: PrismaService) {}

  // The user's saved events, soonest first, in the same shape as GET /events
  async findAll(userId: number) {
    const rows = await this.prisma.savedEvent.findMany({
      where: { userId },
      include: { event: { include: ticketPrices } },
      orderBy: { event: { startDate: 'asc' } },
    });
    return rows.map((row) => ({
      ...withFromPrice(row.event),
      savedAt: row.createdAt,
    }));
  }

  // Saving twice is fine: upsert leaves an existing row as it is
  async save(userId: number, eventId: number) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });
    if (!event) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }
    await this.prisma.savedEvent.upsert({
      where: { userId_eventId: { userId, eventId } },
      update: {},
      create: { userId, eventId },
    });
    return { eventId, saved: true };
  }

  // Removing an event that is not saved is fine too
  async remove(userId: number, eventId: number) {
    await this.prisma.savedEvent.deleteMany({ where: { userId, eventId } });
    return { eventId, saved: false };
  }

  // After login: add the guest's saved events to the account.
  // Ids of events that no longer exist are skipped.
  async merge(userId: number, eventIds: number[]) {
    const existing = await this.prisma.event.findMany({
      where: { id: { in: [...new Set(eventIds)] } },
      select: { id: true },
    });
    if (existing.length > 0) {
      await this.prisma.savedEvent.createMany({
        data: existing.map((e) => ({ userId, eventId: e.id })),
        skipDuplicates: true,
      });
    }
    return this.findAll(userId);
  }
}
