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
import { CreateStayBookingDto } from './dto/create-stay-booking.dto';
import { RecommendQueryDto } from './dto/recommend-query.dto';
import { StaysService } from './stays.service';

type AuthRequest = { user: AuthUser };

// Public: recommendations for an event
@Controller('events')
export class StayRecommendationsController {
  constructor(private readonly staysService: StaysService) {}

  @Get(':id/stays')
  recommend(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: RecommendQueryDto,
  ) {
    return this.staysService.recommend(id, query);
  }
}

// Bookings: every route needs a login
@Controller('stay-bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StayBookingsController {
  constructor(private readonly staysService: StaysService) {}

  @Post()
  book(@Req() req: AuthRequest, @Body() dto: CreateStayBookingDto) {
    return this.staysService.book(req.user.id, dto);
  }

  @Get('mine')
  findMine(@Req() req: AuthRequest) {
    return this.staysService.findMine(req.user.id);
  }

  // GET /stay-bookings?status=PENDING - admin only
  @Get()
  @Roles(Role.ADMIN)
  findAll(
    @Query('status', new ParseEnumPipe(BookingStatus, { optional: true }))
    status?: BookingStatus,
  ) {
    return this.staysService.findAll(status);
  }

  @Patch(':id/approve')
  @Roles(Role.ADMIN)
  approve(@Param('id', ParseIntPipe) id: number) {
    return this.staysService.approve(id);
  }

  @Patch(':id/cancel')
  cancel(@Req() req: AuthRequest, @Param('id', ParseIntPipe) id: number) {
    return this.staysService.cancel(id, req.user);
  }
}
