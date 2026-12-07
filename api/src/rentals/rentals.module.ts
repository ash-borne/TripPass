import { Module } from '@nestjs/common';
import {
  EventVehiclesController,
  RentalsController,
} from './rentals.controller';
import { RentalsService } from './rentals.service';

@Module({
  controllers: [EventVehiclesController, RentalsController],
  providers: [RentalsService],
})
export class RentalsModule {}
