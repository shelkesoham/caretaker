import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { Booking } from '../bookings/entities/booking.entity';
import { SessionEvent } from './entities/session-event.entity';
import { AuthModule } from '../auth/auth.module';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [TypeOrmModule.forFeature([Booking, SessionEvent]), AuthModule, BillingModule],
  controllers: [SessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}