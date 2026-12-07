import {
  Body,
  Controller,
  Delete,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '../generated/prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';
import { TicketTypesService } from './ticket-types.service';

// Admin only. Customers see ticket types through GET /events/:id.
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class TicketTypesController {
  constructor(private readonly ticketTypesService: TicketTypesService) {}

  @Post('events/:eventId/ticket-types')
  create(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Body() dto: CreateTicketTypeDto,
  ) {
    return this.ticketTypesService.create(eventId, dto);
  }

  @Patch('ticket-types/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTicketTypeDto,
  ) {
    return this.ticketTypesService.update(id, dto);
  }

  @Delete('ticket-types/:id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.ticketTypesService.remove(id);
  }
}
