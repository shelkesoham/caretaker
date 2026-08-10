import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { CareSeekerService } from './care-seeker.service';
import { CreateCareRecipientDto } from './dto/create-care-recipient.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { Audited } from '../auth/decorators/audited.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AccountRole } from '../auth/entities/account.entity';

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

  @Patch('care-recipients/:id/location')
  @Audited('care_recipient_location')
  updateLocation(@Param('id') id: string, @Body() dto: UpdateLocationDto) {
    return this.careSeekerService.updateLocation(id, dto.latitude, dto.longitude);
  }

  @Get('care-recipients/:id')
  @Roles(AccountRole.OPS_VERIFICATION, AccountRole.OPS_DISPATCH, AccountRole.OPS_SUPERADMIN)
  @Audited('care_recipient_detail')
  findOne(@Param('id') id: string) {
    return this.careSeekerService.findRecipientById(id);
  }
}