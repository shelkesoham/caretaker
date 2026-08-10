import { Body, Controller, Get, Param, Patch, Query, Req } from '@nestjs/common';
import { AccountRole } from '../auth/entities/account.entity';
import { Audited } from '../auth/decorators/audited.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminService } from './admin.service';
import { UpdateCaretakerAdminStatusDto } from './dto/update-caretaker-admin-status.dto';

@Controller('admin')
@Roles(AccountRole.OPS_VERIFICATION, AccountRole.OPS_SUPERADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @Audited('admin_dashboard')
  getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get('caretakers')
  @Audited('admin_caretaker_list')
  listCaretakers(
    @Query('status') status = 'all',
    @Query('search') search = '',
  ) {
    return this.adminService.listCaretakers(status, search);
  }

  @Get('caretakers/:id')
  @Audited('admin_caretaker_detail')
  getCaretaker(@Param('id') id: string) {
    return this.adminService.getCaretakerDetail(id);
  }

  @Patch('caretakers/:id/profile')
  @Audited('admin_caretaker_profile_update')
  updateCaretakerProfile(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.adminService.updateCaretakerProfile(id, body);
  }

  @Patch('caretakers/:id/status')
  @Audited('admin_caretaker_status')
  updateCaretakerStatus(
    @Param('id') id: string,
    @Body() dto: UpdateCaretakerAdminStatusDto,
    @Req() req: { user: { sub: string } },
  ) {
    return this.adminService.updateCaretakerStatus(id, dto.action, req.user.sub);
  }
}
