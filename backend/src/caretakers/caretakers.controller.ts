import { Body, Controller, Get, Param, Patch, Query, Req } from '@nestjs/common';
import { CaretakersService } from './caretakers.service';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Audited } from '../auth/decorators/audited.decorator';
import { UpdateLocationDto } from './dto/update-location.dto';
import { FindNearbyDto } from './dto/find-nearby.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { AccountRole } from '../auth/entities/account.entity';
@Controller('caretakers')
export class CaretakersController {
  constructor(private caretakersService: CaretakersService) {}

  // Read-only browse: list every online caretaker in the radius, nearest first.
  // Must be declared before ':id' so 'nearby' isn't captured as an :id param.
  @Get('nearby')
  @Roles(AccountRole.CARE_SEEKER, AccountRole.OPS_DISPATCH, AccountRole.OPS_SUPERADMIN)
  @Audited('caretaker_nearby')
  findNearby(@Query() dto: FindNearbyDto) {
    return this.caretakersService.findNearbyCaretakers(
      dto.latitude,
      dto.longitude,
      dto.radius_meters,
      dto.tier,
    );
  }

  // Public-safe trust summary: booleans and dates only, no document contents.
  // Any authenticated user may read it — this is what powers the family app's
  // verification badges. Raw verification records stay locked behind
  // GET /verification/caretakers/:caretakerId (ops_verification / caretaker).
  // Declared before ':id' for the same reason 'nearby' is.
  @Get(':id/trust')
  @Audited('caretaker_trust')
  getTrust(@Param('id') id: string) {
    return this.caretakersService.getTrustSummary(id);
  }

  @Get(':id')
  @Roles(AccountRole.OPS_VERIFICATION, AccountRole.OPS_DISPATCH, AccountRole.OPS_SUPERADMIN)
  @Audited('caretaker')
  findOne(@Param('id') id: string) {
    return this.caretakersService.findOne(id);
  }

  @Get('profile/:id')
  @Roles(AccountRole.OPS_VERIFICATION, AccountRole.OPS_DISPATCH, AccountRole.OPS_SUPERADMIN)
  @Audited('caretaker_profile')
  getProfile(@Param('id') id: string) {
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

  @Patch(':id/profile')
  @Audited('caretaker_profile')
  updateProfile(@Param('id') id: string, @Body() dto: any, @Req() req: any) {
    return this.caretakersService.updateProfile(id, dto);
  }
}