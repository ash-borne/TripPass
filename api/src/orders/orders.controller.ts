import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '../generated/prisma/client';
import type { AuthUser } from '../auth/auth-user.interface';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

type AuthRequest = { user: AuthUser };

// Every route needs a logged-in user
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // POST /orders - buy tickets
  @Post()
  create(@Req() req: AuthRequest, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(req.user.id, dto);
  }

  // GET /orders/mine - the logged-in user's orders
  @Get('mine')
  findMine(@Req() req: AuthRequest) {
    return this.ordersService.findMine(req.user.id);
  }

  // GET /orders?eventId=1 - admin only
  @Get()
  @Roles(Role.ADMIN)
  findAll(
    @Query('eventId', new ParseIntPipe({ optional: true })) eventId?: number,
  ) {
    return this.ordersService.findAll(eventId);
  }

  // PATCH /orders/:id/cancel - the buyer or an admin
  @Patch(':id/cancel')
  cancel(@Req() req: AuthRequest, @Param('id', ParseIntPipe) id: number) {
    return this.ordersService.cancel(id, req.user);
  }
}
