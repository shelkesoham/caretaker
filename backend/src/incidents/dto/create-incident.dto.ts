import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { IncidentSeverity } from '../entities/incident.entity';

export class CreateIncidentDto {
  @IsOptional()
  @IsUUID()
  booking_id?: string;

  @IsEnum(IncidentSeverity)
  severity: IncidentSeverity;

  @IsOptional()
  @IsString()
  category?: string;

  @IsString()
  description: string;
}