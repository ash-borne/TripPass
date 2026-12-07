import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BookingStatus, Role } from '../generated/prisma/client';
import type { AuthUser } from '../auth/auth-user.interface';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateRentalDto } from './dto/create-rental.dto';
import { VehiclesQueryDto } from './dto/vehicles-query.dto';
import { RentalsService } from './rentals.service';

type AuthRequest = { user: AuthUser };

// Public: cars for an event, priced for its dates
@Controller('events')
export class EventVehiclesController {
  constructor(private readonly rentalsService: RentalsService) {}

  @Get(':id/vehicles')
  findForEvent(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: VehiclesQueryDto,
  ) {
    return this.rentalsService.findForEvent(id, query);
  }
}

// Rentals: every route needs a login
@Controller('rentals')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RentalsController {
  constructor(private readonly rentalsService: RentalsService) {}

  @Post()
  book(@Req() req: AuthRequest, @Body() dto: CreateRentalDto) {
    return this.rentalsService.book(req.user.id, dto);
  }

  @Get('mine')
  findMine(@Req() req: AuthRequest) {
    return this.rentalsService.findMine(req.user.id);
  }

  // GET /rentals?status=PENDING - admin only
  @Get()
  @Roles(Role.ADMIN)
  findAll(
    @Query('status', new ParseEnumPipe(BookingStatus, { optional: true }))
    status?: BookingStatus,
  ) {
    return this.rentalsService.findAll(status);
  }

  @Patch(':id/approve')
  @Roles(Role.ADMIN)
  approve(@Param('id', ParseIntPipe) id: number) {
    return this.rentalsService.approve(id);
  }

  @Patch(':id/cancel')
  cancel(@Req() req: AuthRequest, @Param('id', ParseIntPipe) id: number) {
    return this.rentalsService.cancel(id, req.user);
  }
}
