import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { CreateSessionEventDto } from './dto/create-session-event.dto';
import { SessionEventType } from './entities/session-event.entity';
import { Audited } from '../auth/decorators/audited.decorator';

@Controller('bookings')
export class SessionsController {
  constructor(private sessionsService: SessionsService) {}

  @Post(':id/checkin')
  @Audited('session_checkin')
  checkin(@Param('id') id: string, @Req() req: any) {
    return this.sessionsService.checkin(id, req.user.sub, req.user.role);
  }

  @Post(':id/events')
  @Audited('session_event')
  logEvent(@Param('id') id: string, @Body() dto: CreateSessionEventDto, @Req() req: any) {
    return this.sessionsService.logEvent(id, dto, req.user.sub, req.user.role);
  }

  // The visit timeline for the family app. Excludes location_ping unless
  // explicitly asked for via ?type= — see SessionsService.listEvents.
  @Get(':id/events')
  @Audited('session_event_list')
  listEvents(@Param('id') id: string, @Query('type') type: SessionEventType | undefined, @Req() req: any) {
    return this.sessionsService.listEvents(id, req.user.sub, req.user.role, type);
  }

  @Get(':id/location')
  @Audited('session_location')
  getLatestLocation(@Param('id') id: string, @Req() req: any) {
    return this.sessionsService.getLatestLocation(id, req.user.sub, req.user.role);
  }

  @Post(':id/checkout')
  @Audited('session_checkout')
  checkout(@Param('id') id: string, @Req() req: any) {
    return this.sessionsService.checkout(id, req.user.sub, req.user.role);
  }
}