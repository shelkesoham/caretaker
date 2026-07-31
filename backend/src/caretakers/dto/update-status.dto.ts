import { IsEnum } from 'class-validator';
import { AvailabilityStatus } from '../entities/caretaker.entity';

export class UpdateStatusDto {
  @IsEnum(AvailabilityStatus)
  status: AvailabilityStatus;
}