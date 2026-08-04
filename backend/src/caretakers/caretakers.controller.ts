import { Body, Controller, Get, Param, Patch, Req } from '@nestjs/common';
import { CaretakersService } from './caretakers.service';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Audited } from '../auth/decorators/audited.decorator';
import { UpdateLocationDto } from './dto/update-location.dto';
@Controller('caretakers')
export class CaretakersController {
  constructor(private caretakersService: CaretakersService) {}

  @Get(':id')
  @Audited('caretaker')
  findOne(@Param('id') id: string) {
    return this.caretakersService.findOne(id);
  }

  @Patch(':id/status')
  @Audited('caretaker_status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateStatusDto, @Req() req: any) {
    return this.caretakersService.updateStatus(id, dto.status, req.user.sub, req.user.role);
  }

  @Patch(':id/location')
  @Audited('caretaker_location')
  updateLocation(@Param('id') id: string, @Body() dto: UpdateLocationDto, @Req() req: any) {
    return this.caretakersService.updateLocation(id, dto.latitude, dto.longitude);
  }
}