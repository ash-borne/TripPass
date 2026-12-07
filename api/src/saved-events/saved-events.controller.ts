import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.interface';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MergeSavedEventsDto } from './dto/merge-saved-events.dto';
import { SavedEventsService } from './saved-events.service';

type AuthRequest = { user: AuthUser };

// Each user only ever sees and changes their own list
@Controller('saved-events')
@UseGuards(JwtAuthGuard)
export class SavedEventsController {
  constructor(private readonly savedEventsService: SavedEventsService) {}

  @Get()
  findAll(@Req() req: AuthRequest) {
    return this.savedEventsService.findAll(req.user.id);
  }

  // PUT because saving is idempotent: doing it twice has the same result
  @Put(':eventId')
  save(
    @Req() req: AuthRequest,
    @Param('eventId', ParseIntPipe) eventId: number,
  ) {
    return this.savedEventsService.save(req.user.id, eventId);
  }

  @Delete(':eventId')
  remove(
    @Req() req: AuthRequest,
    @Param('eventId', ParseIntPipe) eventId: number,
  ) {
    return this.savedEventsService.remove(req.user.id, eventId);
  }

  @Post('merge')
  merge(@Req() req: AuthRequest, @Body() dto: MergeSavedEventsDto) {
    return this.savedEventsService.merge(req.user.id, dto.eventIds);
  }
}
