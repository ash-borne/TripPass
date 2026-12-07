import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import type { AuthUser } from '../auth/auth-user.interface';
import { toDay } from '../common/dates';
import { lineTotal } from '../common/pricing';
import { checkTripDates, defaultTripDates } from '../common/trip-dates';
import { PrismaService } from '../prisma/prisma.service';
import { TRANSACTION_CONFLICT, isPrismaError } from '../prisma/prisma-errors';
import { CreateStayBookingDto } from './dto/create-stay-booking.dto';
import { RecommendQueryDto } from './dto/recommend-query.dto';
import { MAX_DISTANCE_KM, boundingBox, distanceKm, rankStays } from './ranking';

// Bookings that hold a room. Cancelled ones free it again.
const ACTIVE = { in: ['PENDING', 'CONFIRMED'] as ('PENDING' | 'CONFIRMED')[] };

// Two date ranges overlap when each starts before the other ends
const overlapping = (checkIn: Date, checkOut: Date) => ({
  status: ACTIVE,
  checkIn: { lt: checkOut },
  checkOut: { gt: checkIn },
});

const include = {
  room: {
    select: {
      id: true,
      name: true,
      capacity: true,
      pricePerNight: true,
      accommodation: {
        select: { id: true, name: true, type: true, address: true, city: true },
      },
    },
  },
  event: { select: { id: true, title: true, startDate: true, endDate: true } },
} satisfies Prisma.StayBookingInclude;

@Injectable()
export class StaysService {
  constructor(private readonly prisma: PrismaService) {}

  // GET /events/:id/stays - places near the venue with a free room, ranked
  async recommend(eventId: number, query: RecommendQueryDto) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });
    if (!event) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }
    const defaults = defaultTripDates(event);
    const { checkIn, checkOut, nights } = checkTripDates(
      event,
      query.checkIn ?? defaults.checkIn,
      query.checkOut ?? defaults.checkOut,
    );

    // Places in a box around the venue, with the rooms big enough for the
    // group and any bookings that clash with these dates
    const places = await this.prisma.accommodation.findMany({
      where: boundingBox(event, MAX_DISTANCE_KM),
      include: {
        rooms: {
          where: { capacity: { gte: query.guests } },
          orderBy: { pricePerNight: 'asc' },
          include: {
            stayBookings: {
              where: overlapping(checkIn, checkOut),
              select: { id: true },
            },
          },
        },
      },
    });

    const candidates = places.flatMap(({ rooms, ...place }) => {
      const km = distanceKm(event, place);
      // Rooms are sorted by price, so the first free one is the cheapest
      const room = rooms.find((r) => r.stayBookings.length === 0);
      if (km > MAX_DISTANCE_KM || !room) return [];
      return [
        {
          accommodation: place,
          room: {
            id: room.id,
            name: room.name,
            capacity: room.capacity,
            pricePerNight: room.pricePerNight,
          },
          distanceKm: Math.round(km * 10) / 10,
          total: lineTotal(room.pricePerNight, nights),
        },
      ];
    });

    return {
      event: {
        id: event.id,
        title: event.title,
        venue: event.venue,
        city: event.city,
      },
      checkIn,
      checkOut,
      nights,
      guests: query.guests,
      sort: query.sort,
      results: rankStays(candidates, query.sort),
    };
  }

  // POST /stay-bookings
  async book(userId: number, dto: CreateStayBookingDto) {
    const [room, event] = await Promise.all([
      this.prisma.room.findUnique({
        where: { id: dto.roomId },
        include: { accommodation: true },
      }),
      this.prisma.event.findUnique({ where: { id: dto.eventId } }),
    ]);
    if (!room) throw new NotFoundException(`Room ${dto.roomId} not found`);
    if (!event) throw new NotFoundException(`Event ${dto.eventId} not found`);

    const { checkIn, checkOut, nights } = checkTripDates(
      event,
      dto.checkIn,
      dto.checkOut,
    );
    if (dto.guests > room.capacity) {
      throw new BadRequestException(
        `${room.name} sleeps at most ${room.capacity} guest${room.capacity === 1 ? '' : 's'}`,
      );
    }
    if (distanceKm(event, room.accommodation) > MAX_DISTANCE_KM) {
      throw new BadRequestException('This place is too far from the event');
    }
    // Stays are part of an event trip: a ticket comes first
    const ticket = await this.prisma.ticketOrder.findFirst({
      where: { userId, eventId: event.id, status: 'CONFIRMED' },
    });
    if (!ticket) {
      throw new ForbiddenException(
        'Book a ticket for this event before booking a stay',
      );
    }
    const total = lineTotal(room.pricePerNight, nights);

    try {
      // Check and create in one serializable transaction, so two people
      // booking the same room for the same nights cannot both succeed
      return await this.prisma.$transaction(
        async (tx) => {
          const clash = await tx.stayBooking.findFirst({
            where: { roomId: room.id, ...overlapping(checkIn, checkOut) },
          });
          if (clash) {
            throw new ConflictException(
              `${room.name} at ${room.accommodation.name} is already booked for some of those nights`,
            );
          }
          return tx.stayBooking.create({
            data: {
              userId,
              roomId: room.id,
              eventId: event.id,
              checkIn,
              checkOut,
              guests: dto.guests,
              nights,
              total,
            },
            include,
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          // The hosted database is far away, so allow more than the defaults
          maxWait: 10_000,
          timeout: 15_000,
        },
      );
    } catch (error) {
      if (isPrismaError(error, TRANSACTION_CONFLICT)) {
        throw new ConflictException(
          'Someone else just booked this room. Please pick another.',
        );
      }
      throw error;
    }
  }

  findMine(userId: number) {
    return this.prisma.stayBooking.findMany({
      where: { userId },
      include,
      orderBy: { checkIn: 'asc' },
    });
  }

  // Admin: all bookings, optionally only one status (e.g. PENDING)
  findAll(status?: 'PENDING' | 'CONFIRMED' | 'CANCELLED') {
    return this.prisma.stayBooking.findMany({
      where: status ? { status } : {},
      include: {
        ...include,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { checkIn: 'asc' },
    });
  }

  // Admin: PENDING -> CONFIRMED
  async approve(id: number) {
    const booking = await this.findOrThrow(id);
    if (booking.status !== 'PENDING') {
      throw new BadRequestException(
        `Only pending bookings can be approved (this one is ${booking.status.toLowerCase()})`,
      );
    }
    return this.prisma.stayBooking.update({
      where: { id },
      data: { status: 'CONFIRMED' },
      include,
    });
  }

  // The guest or an admin, before check-in day
  async cancel(id: number, user: AuthUser) {
    const booking = await this.findOrThrow(id);
    if (booking.userId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only cancel your own bookings');
    }
    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('This booking is already cancelled');
    }
    if (booking.checkIn <= toDay(new Date())) {
      throw new BadRequestException(
        'A stay cannot be cancelled on or after check-in day',
      );
    }
    return this.prisma.stayBooking.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include,
    });
  }

  private async findOrThrow(id: number) {
    const booking = await this.prisma.stayBooking.findUnique({ where: { id } });
    if (!booking) {
      throw new NotFoundException(`Stay booking ${id} not found`);
    }
    return booking;
  }
}
