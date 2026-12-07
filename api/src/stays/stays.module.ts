import { Module } from '@nestjs/common';
import {
  StayBookingsController,
  StayRecommendationsController,
} from './stays.controller';
import { StaysService } from './stays.service';

@Module({
  controllers: [StayRecommendationsController, StayBookingsController],
  providers: [StaysService],
})
export class StaysModule {}
