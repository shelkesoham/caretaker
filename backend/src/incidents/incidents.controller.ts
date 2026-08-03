import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { UpdateIncidentDto } from './dto/update-incident.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { Audited } from '../auth/decorators/audited.decorator';
import { AccountRole } from '../auth/entities/account.entity';

@Controller('incidents')
export class IncidentsController {
  constructor(private incidentsService: IncidentsService) {}

  @Post()
  @Audited('incident')
  create(@Body() dto: CreateIncidentDto, @Req() req: any) {
    return this.incidentsService.create(dto, req.user.sub);
  }

  @Get(':id')
  @Roles(AccountRole.OPS_TRUST_SAFETY, AccountRole.OPS_SUPPORT, AccountRole.OPS_SUPERADMIN)
  @Audited('incident')
  findOne(@Param('id') id: string) {
    return this.incidentsService.findOne(id);
  }

  @Get()
  @Roles(AccountRole.OPS_TRUST_SAFETY, AccountRole.OPS_SUPPORT, AccountRole.OPS_SUPERADMIN)
  @Audited('incident_list')
  findAll(@Query('status') status?: string) {
    return this.incidentsService.findAll(status);
  }

  @Patch(':id')
  @Roles(AccountRole.OPS_TRUST_SAFETY, AccountRole.OPS_SUPERADMIN)
  @Audited('incident')
  update(@Param('id') id: string, @Body() dto: UpdateIncidentDto, @Req() req: any) {
    return this.incidentsService.update(id, dto, req.user.sub);
  }
}