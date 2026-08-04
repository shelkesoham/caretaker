import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DispatchController } from './dispatch.controller';
import { DispatchService } from './dispatch.service';
import { DispatchTimeoutJob } from './dispatch-timeout.job';
import { DispatchAttempt } from './entities/dispatch-attempt.entity';
import { Booking } from '../bookings/entities/booking.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DispatchAttempt, Booking])],
  controllers: [DispatchController],
  providers: [DispatchService, DispatchTimeoutJob],
  exports: [DispatchService],
})
export class DispatchModule {}