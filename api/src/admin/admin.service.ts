import { Injectable } from '@nestjs/common';
import { toDay } from '../common/dates';
import { PrismaService } from '../prisma/prisma.service';

const active = { in: ['PENDING' as const, 'CONFIRMED' as const] };

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // GET /admin/summary - the numbers at the top of the admin page.
  // Plain reads side by side (no transaction, see events.service).
  async summary(today = new Date()) {
    const [events, tickets, stays, rentals, pendingStays, pendingRentals] =
      await Promise.all([
        this.prisma.event.count({ where: { endDate: { gte: toDay(today) } } }),
        this.prisma.ticketOrder.aggregate({
          where: { status: 'CONFIRMED' },
          _sum: { quantity: true, total: true },
        }),
        this.prisma.stayBooking.aggregate({
          where: { status: active },
          _sum: { total: true },
        }),
        this.prisma.rentalBooking.aggregate({
          where: { status: active },
          _sum: { total: true },
        }),
        this.prisma.stayBooking.count({ where: { status: 'PENDING' } }),
        this.prisma.rentalBooking.count({ where: { status: 'PENDING' } }),
      ]);

    const ticketSales = tickets._sum.total ?? 0;
    const staySales = stays._sum.total ?? 0;
    const rentalSales = rentals._sum.total ?? 0;
    return {
      upcomingEvents: events,
      ticketsSold: tickets._sum.quantity ?? 0,
      pendingRequests: pendingStays + pendingRentals,
      sales: {
        tickets: ticketSales,
        stays: staySales,
        rentals: rentalSales,
        total: ticketSales + staySales + rentalSales,
      },
    };
  }
}
