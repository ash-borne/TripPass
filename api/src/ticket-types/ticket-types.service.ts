import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  FOREIGN_KEY_VIOLATION,
  UNIQUE_VIOLATION,
  isPrismaError,
} from '../prisma/prisma-errors';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';

@Injectable()
export class TicketTypesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(eventId: number, dto: CreateTicketTypeDto) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });
    if (!event) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }
    try {
      return await this.prisma.ticketType.create({ data: { ...dto, eventId } });
    } catch (error) {
      if (isPrismaError(error, UNIQUE_VIOLATION)) {
        throw new ConflictException(
          `This event already has a "${dto.name}" ticket`,
        );
      }
      throw error;
    }
  }

  async update(id: number, dto: UpdateTicketTypeDto) {
    const ticketType = await this.prisma.ticketType.findUnique({
      where: { id },
    });
    if (!ticketType) {
      throw new NotFoundException(`Ticket type ${id} not found`);
    }
    // Cannot shrink below what has already been sold
    if (dto.quantity !== undefined && dto.quantity < ticketType.sold) {
      throw new BadRequestException(
        `${ticketType.sold} tickets are already sold, so quantity cannot be lower`,
      );
    }
    return this.prisma.ticketType.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    try {
      await this.prisma.ticketType.delete({ where: { id } });
      return { deleted: true };
    } catch (error) {
      if (isPrismaError(error, FOREIGN_KEY_VIOLATION)) {
        throw new ConflictException(
          'Ticket types with orders cannot be deleted',
        );
      }
      throw error;
    }
  }
}
