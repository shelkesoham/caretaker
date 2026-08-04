import { Body, Controller, Delete, Get, Param, Post, Query, Req } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { Audited } from '../auth/decorators/audited.decorator';

@Controller('bookings')
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Post()
  @Audited('booking')
  create(@Body() dto: CreateBookingDto) {
    return this.bookingsService.create(dto);
  }

  @Get(':id')
  @Audited('booking')
  findOne(@Param('id') id: string) {
    return this.bookingsService.findOne(id);
  }

  @Get()
  @Audited('booking_list')
  findAll(@Query('status') status?: string) {
    return this.bookingsService.findAll(status);
  }

  @Delete(':id')
  @Audited('booking')
  cancel(@Param('id') id: string, @Body('reason') reason?: string) {
    return this.bookingsService.cancel(id, reason);
  }

  @Post(':id/emergency')
  @Audited('booking_emergency')
  triggerEmergency(@Param('id') id: string, @Req() req: any) {
    return this.bookingsService.triggerEmergency(id, req.user.sub);
  }
}
