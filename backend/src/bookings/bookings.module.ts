import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { Booking } from './entities/booking.entity';
import { IncidentsModule } from '../incidents/incidents.module';
import { DispatchModule } from '../dispatch/dispatch.module';

@Module({
  imports: [TypeOrmModule.forFeature([Booking]), IncidentsModule, DispatchModule],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
