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
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';

const include = {
  ticketType: { select: { id: true, name: true } },
  event: {
    select: {
      id: true,
      title: true,
      city: true,
      venue: true,
      startDate: true,
      endDate: true,
    },
  },
} satisfies Prisma.TicketOrderInclude;

// The hosted database is far away, so allow more than the default 5 s
const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 };

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateOrderDto) {
    const ticketType = await this.prisma.ticketType.findUnique({
      where: { id: dto.ticketTypeId },
      include: { event: true },
    });
    if (!ticketType) {
      throw new NotFoundException(`Ticket type ${dto.ticketTypeId} not found`);
    }
    if (ticketType.event.endDate < toDay(new Date())) {
      throw new BadRequestException('This event has already ended');
    }
    const total = lineTotal(ticketType.price, dto.quantity);

    return this.prisma.$transaction(async (tx) => {
      // Add to "sold" first. The UPDATE locks the row, so a second buyer at
      // the same moment waits here and then sees the new count.
      const updated = await tx.ticketType.update({
        where: { id: ticketType.id },
        data: { sold: { increment: dto.quantity } },
      });
      if (updated.sold > updated.quantity) {
        // Throwing inside the transaction undoes the increment
        const left = updated.quantity - (updated.sold - dto.quantity);
        throw new ConflictException(
          left > 0
            ? `Only ${left} ${ticketType.name} ticket${left === 1 ? '' : 's'} left`
            : `${ticketType.name} tickets are sold out`,
        );
      }
      return tx.ticketOrder.create({
        data: {
          userId,
          ticketTypeId: ticketType.id,
          eventId: ticketType.eventId,
          quantity: dto.quantity,
          unitPrice: ticketType.price,
          total,
        },
        include,
      });
    }, TX_OPTIONS);
  }

  findMine(userId: number) {
    return this.prisma.ticketOrder.findMany({
      where: { userId },
      include,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Admin: every order, optionally for one event
  findAll(eventId?: number) {
    return this.prisma.ticketOrder.findMany({
      where: eventId ? { eventId } : {},
      include: {
        ...include,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // The buyer or an admin can cancel before the event starts.
  // The tickets go back on sale.
  async cancel(id: number, user: AuthUser) {
    const order = await this.prisma.ticketOrder.findUnique({
      where: { id },
      include: { event: true },
    });
    if (!order) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    if (order.userId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only cancel your own orders');
    }
    if (order.status === 'CANCELLED') {
      throw new BadRequestException('This order is already cancelled');
    }
    if (order.event.startDate <= toDay(new Date())) {
      throw new BadRequestException(
        'Orders cannot be cancelled once the event has started',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.ticketType.update({
        where: { id: order.ticketTypeId },
        data: { sold: { decrement: order.quantity } },
      });
      return tx.ticketOrder.update({
        where: { id },
        data: { status: 'CANCELLED' },
        include,
      });
    }, TX_OPTIONS);
  }
}
