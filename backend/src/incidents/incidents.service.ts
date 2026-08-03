import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Incident, IncidentSeverity } from './entities/incident.entity';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { UpdateIncidentDto } from './dto/update-incident.dto';

@Injectable()
export class IncidentsService {
  constructor(
    @InjectRepository(Incident) private incidentsRepo: Repository<Incident>,
  ) {}

  create(dto: CreateIncidentDto, reportedByAccountId: string) {
    const incident = this.incidentsRepo.create({
      booking: dto.booking_id ? ({ id: dto.booking_id } as any) : null,
      reported_by: { id: reportedByAccountId } as any,
      severity: dto.severity,
      category: dto.category,
      description: dto.description,
    });
    return this.incidentsRepo.save(incident);
  }

  async findOne(id: string) {
    const incident = await this.incidentsRepo.findOne({
      where: { id },
      relations: { reported_by: true, assigned_to_ops: true, booking: true },
    });
    if (!incident) throw new NotFoundException('Incident not found');
    return incident;
  }

  findAll(status?: string) {
    return this.incidentsRepo.find({
      where: status ? { status } : {},
      order: { reported_at: 'DESC' },
    });
  }

  async update(id: string, dto: UpdateIncidentDto, assignedToOpsId: string) {
    const incident = await this.findOne(id);
    if (dto.status) incident.status = dto.status;
    if (dto.resolution_notes) incident.resolution_notes = dto.resolution_notes;
    incident.assigned_to_ops = { id: assignedToOpsId } as any;
    if (dto.status === 'resolved') incident.resolved_at = new Date();
    return this.incidentsRepo.save(incident);
  }

  /**
   * Used directly by BookingsService's emergency flow (Section 3) — kept
   * as a plain create call with no extra checks, since an emergency must
   * never be blocked by anything.
   */
  createEmergencyIncident(bookingId: string, reportedByAccountId: string, description: string) {
    const incident = this.incidentsRepo.create({
      booking: { id: bookingId } as any,
      reported_by: { id: reportedByAccountId } as any,
      severity: IncidentSeverity.LEVEL_3_SAFETY_EMERGENCY,
      category: 'emergency_button',
      description,
    });
    return this.incidentsRepo.save(incident);
  }
}