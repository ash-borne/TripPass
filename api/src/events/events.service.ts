import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { toDay } from '../common/dates';
import { PrismaService } from '../prisma/prisma.service';
import { FOREIGN_KEY_VIOLATION, isPrismaError } from '../prisma/prisma-errors';
import { CreateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryEventsDto) {
    const where: Prisma.EventWhereInput = {
      // Hide events that have already finished unless "from" says otherwise
      endDate: { gte: toDay(query.from ?? new Date()) },
    };
    if (query.to) {
      where.startDate = { lte: new Date(query.to) };
    }
    if (query.city) {
      where.city = { equals: query.city, mode: 'insensitive' };
    }
    if (query.category) {
      where.category = query.category;
    }
    if (query.q) {
      // Case-insensitive match on title, venue or description
      where.OR = [
        { title: { contains: query.q, mode: 'insensitive' } },
        { venue: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const [events, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: { startDate: 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        include: { ticketTypes: { select: { price: true } } },
      }),
      this.prisma.event.count({ where }),
    ]);
    // Replace the ticket list with the cheapest price, for "From KES ..." on cards
    const items = events.map(({ ticketTypes, ...event }) => ({
      ...event,
      fromPrice: ticketTypes.length
        ? Math.min(...ticketTypes.map((t) => t.price))
        : null,
    }));
    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  // Distinct cities, for the search filter drop-down
  async findCities() {
    const rows = await this.prisma.event.findMany({
      distinct: ['city'],
      select: { city: true },
      orderBy: { city: 'asc' },
    });
    return rows.map((r) => r.city);
  }

  async findOne(id: number) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: { ticketTypes: { orderBy: { price: 'asc' } } },
    });
    if (!event) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    // Tell the client how many of each ticket are left
    const ticketTypes = event.ticketTypes.map((t) => ({
      ...t,
      available: Math.max(t.quantity - t.sold, 0),
    }));
    return { ...event, ticketTypes };
  }

  create(dto: CreateEventDto) {
    this.checkDates(dto.startDate, dto.endDate);
    return this.prisma.event.create({ data: dto });
  }

  async update(id: number, dto: UpdateEventDto) {
    const existing = await this.findOne(id);
    this.checkDates(
      dto.startDate ?? existing.startDate,
      dto.endDate ?? existing.endDate,
    );
    return this.prisma.event.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    try {
      await this.prisma.event.delete({ where: { id } });
    } catch (error) {
      if (isPrismaError(error, FOREIGN_KEY_VIOLATION)) {
        throw new ConflictException(
          'Events with ticket orders cannot be deleted',
        );
      }
      throw error;
    }
    return { deleted: true };
  }

  private checkDates(start: string | Date, end: string | Date) {
    if (new Date(end) < new Date(start)) {
      throw new BadRequestException('endDate cannot be before startDate');
    }
  }
}
