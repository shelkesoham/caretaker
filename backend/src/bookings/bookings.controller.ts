import { Controller, Param, Post, Req } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { Audited } from '../auth/decorators/audited.decorator';

@Controller('bookings')
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Post(':id/emergency')
  @Audited('booking_emergency')
  triggerEmergency(@Param('id') id: string, @Req() req: any) {
    return this.bookingsService.triggerEmergency(id, req.user.sub);
  }
}