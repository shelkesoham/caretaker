import { IsEnum, IsOptional } from 'class-validator';
import { VerificationStatus } from '../entities/reference-check.entity';

export class ListPendingDto {
  @IsOptional()
  @IsEnum(VerificationStatus)
  status?: VerificationStatus;
}
