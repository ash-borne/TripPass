import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdminModule } from './admin/admin.module';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { OrdersModule } from './orders/orders.module';
import { PrismaModule } from './prisma/prisma.module';
import { RentalsModule } from './rentals/rentals.module';
import { SavedEventsModule } from './saved-events/saved-events.module';
import { StaysModule } from './stays/stays.module';
import { TicketTypesModule } from './ticket-types/ticket-types.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    EventsModule,
    TicketTypesModule,
    OrdersModule,
    SavedEventsModule,
    StaysModule,
    RentalsModule,
    AdminModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
