import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { CareSeekerService } from './care-seeker.service';
import { CreateCareRecipientDto } from './dto/create-care-recipient.dto';
import { Audited } from '../auth/decorators/audited.decorator';

@Controller()
export class CareSeekerController {
  constructor(private careSeekerService: CareSeekerService) {}

  @Get('me/seeker')
  @Audited('seeker')
  getMySeeker(@Req() req: any) {
    return this.careSeekerService.getOrCreateMySeeker(req.user.sub);
  }

  @Post('care-recipients')
  @Audited('care_recipient')
  createCareRecipient(@Body() dto: CreateCareRecipientDto, @Req() req: any) {
    return this.careSeekerService.createCareRecipient(req.user.sub, dto);
  }

  @Get('care-recipients')
  @Audited('care_recipient_list')
  listCareRecipients(@Req() req: any) {
    return this.careSeekerService.listMyCareRecipients(req.user.sub);
  }
}