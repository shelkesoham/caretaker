import { Body, Controller, Delete, Get, Param, Post, Query, Req } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { Audited } from '../auth/decorators/audited.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AccountRole } from '../auth/entities/account.entity';

@Controller('bookings')
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Post()
  @Roles(AccountRole.CARE_SEEKER)
  @Audited('booking')
  create(@Body() dto: CreateBookingDto, @Req() req: any) {
    return this.bookingsService.create(dto, req.user.sub);
  }

  @Get(':id')
  @Audited('booking')
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.bookingsService.findOne(id, req.user.sub, req.user.role);
  }

  @Get()
  @Audited('booking_list')
  findAll(@Query('status') status: string | undefined, @Req() req: any) {
    return this.bookingsService.findAll(status, req.user.sub, req.user.role);
  }

  @Delete(':id')
  @Audited('booking')
  cancel(@Param('id') id: string, @Body('reason') reason: string | undefined, @Req() req: any) {
    return this.bookingsService.cancel(id, reason, req.user.sub, req.user.role);
  }

  @Post(':id/emergency')
  @Audited('booking_emergency')
  triggerEmergency(@Param('id') id: string, @Req() req: any) {
    return this.bookingsService.triggerEmergency(id, req.user.sub, req.user.role);
  }
}
