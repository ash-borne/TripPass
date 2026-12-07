import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '../generated/prisma/client';
import type { AuthUser } from '../auth/auth-user.interface';
import { toDay } from '../common/dates';
import { rentalPrice } from '../common/pricing';
import { checkTripDates, defaultTripDates } from '../common/trip-dates';
import { PrismaService } from '../prisma/prisma.service';
import { TRANSACTION_CONFLICT, isPrismaError } from '../prisma/prisma-errors';
import { CreateRentalDto } from './dto/create-rental.dto';
import { VehiclesQueryDto } from './dto/vehicles-query.dto';

// Bookings that hold a car. Cancelled ones free it again.
const ACTIVE = { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] };

// Two date ranges overlap when each starts before the other ends.
// The return day itself is free for the next renter.
const overlapping = (start: Date, end: Date) => ({
  status: ACTIVE,
  startDate: { lt: end },
  endDate: { gt: start },
});

const include = {
  vehicle: {
    select: { id: true, name: true, category: true, seats: true, city: true },
  },
  event: { select: { id: true, title: true, startDate: true, endDate: true } },
} satisfies Prisma.RentalBookingInclude;

@Injectable()
export class RentalsService {
  constructor(private readonly prisma: PrismaService) {}

  // GET /events/:id/vehicles - cars in the event's city, priced for the dates.
  // Booked cars are listed too, marked unavailable.
  async findForEvent(eventId: number, query: VehiclesQueryDto) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });
    if (!event) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }
    const defaults = defaultTripDates(event);
    const {
      checkIn: startDate,
      checkOut: endDate,
      nights: days,
    } = checkTripDates(
      event,
      query.startDate ?? defaults.checkIn,
      query.endDate ?? defaults.checkOut,
    );

    const vehicles = await this.prisma.vehicle.findMany({
      where: {
        city: { equals: event.city, mode: 'insensitive' },
        seats: { gte: query.seats },
        // Asking for a driver hides self-drive-only cars
        ...(query.withDriver ? { driverPricePerDay: { not: null } } : {}),
      },
      include: {
        rentalBookings: {
          where: overlapping(startDate, endDate),
          select: { id: true },
        },
      },
      orderBy: { pricePerDay: 'asc' },
    });

    const items = vehicles.map(({ rentalBookings, ...vehicle }) => ({
      ...vehicle,
      available: rentalBookings.length === 0,
      price: rentalPrice(
        vehicle.pricePerDay,
        days,
        vehicle.driverPricePerDay,
        query.withDriver,
      ),
    }));
    // Available cars first, each group cheapest first
    items.sort((a, b) => Number(b.available) - Number(a.available));

    return {
      event: { id: event.id, title: event.title, city: event.city },
      startDate,
      endDate,
      days,
      seats: query.seats,
      withDriver: query.withDriver,
      items,
    };
  }

  // POST /rentals
  async book(userId: number, dto: CreateRentalDto) {
    const [vehicle, event] = await Promise.all([
      this.prisma.vehicle.findUnique({ where: { id: dto.vehicleId } }),
      this.prisma.event.findUnique({ where: { id: dto.eventId } }),
    ]);
    if (!vehicle)
      throw new NotFoundException(`Vehicle ${dto.vehicleId} not found`);
    if (!event) throw new NotFoundException(`Event ${dto.eventId} not found`);

    const {
      checkIn: startDate,
      checkOut: endDate,
      nights: days,
    } = checkTripDates(event, dto.startDate, dto.endDate);
    if (vehicle.city.toLowerCase() !== event.city.toLowerCase()) {
      throw new BadRequestException(
        `This car is picked up in ${vehicle.city}, not ${event.city}`,
      );
    }
    if (dto.withDriver && vehicle.driverPricePerDay === null) {
      throw new BadRequestException(`${vehicle.name} is self-drive only`);
    }
    // Rentals are part of an event trip: a ticket comes first
    const ticket = await this.prisma.ticketOrder.findFirst({
      where: { userId, eventId: event.id, status: 'CONFIRMED' },
    });
    if (!ticket) {
      throw new ForbiddenException(
        'Book a ticket for this event before renting a car',
      );
    }
    const { total } = rentalPrice(
      vehicle.pricePerDay,
      days,
      vehicle.driverPricePerDay,
      dto.withDriver,
    );

    try {
      // Check and create in one serializable transaction, so the same car
      // cannot be rented twice for overlapping days
      return await this.prisma.$transaction(
        async (tx) => {
          const clash = await tx.rentalBooking.findFirst({
            where: {
              vehicleId: vehicle.id,
              ...overlapping(startDate, endDate),
            },
          });
          if (clash) {
            throw new ConflictException(
              `${vehicle.name} is already rented for some of those days`,
            );
          }
          return tx.rentalBooking.create({
            data: {
              userId,
              vehicleId: vehicle.id,
              eventId: event.id,
              startDate,
              endDate,
              days,
              withDriver: dto.withDriver,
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
          'Someone else just rented this car. Please pick another.',
        );
      }
      throw error;
    }
  }

  findMine(userId: number) {
    return this.prisma.rentalBooking.findMany({
      where: { userId },
      include,
      orderBy: { startDate: 'asc' },
    });
  }

  // Admin: all rentals, optionally only one status (e.g. PENDING)
  findAll(status?: BookingStatus) {
    return this.prisma.rentalBooking.findMany({
      where: status ? { status } : {},
      include: {
        ...include,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { startDate: 'asc' },
    });
  }

  // Admin: PENDING -> CONFIRMED
  async approve(id: number) {
    const rental = await this.findOrThrow(id);
    if (rental.status !== 'PENDING') {
      throw new BadRequestException(
        `Only pending rentals can be approved (this one is ${rental.status.toLowerCase()})`,
      );
    }
    return this.prisma.rentalBooking.update({
      where: { id },
      data: { status: 'CONFIRMED' },
      include,
    });
  }

  // The renter or an admin, before pick-up day
  async cancel(id: number, user: AuthUser) {
    const rental = await this.findOrThrow(id);
    if (rental.userId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only cancel your own rentals');
    }
    if (rental.status === 'CANCELLED') {
      throw new BadRequestException('This rental is already cancelled');
    }
    if (rental.startDate <= toDay(new Date())) {
      throw new BadRequestException(
        'A rental cannot be cancelled on or after pick-up day',
      );
    }
    return this.prisma.rentalBooking.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include,
    });
  }

  private async findOrThrow(id: number) {
    const rental = await this.prisma.rentalBooking.findUnique({
      where: { id },
    });
    if (!rental) {
      throw new NotFoundException(`Rental ${id} not found`);
    }
    return rental;
  }
}
