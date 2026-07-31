import { IsEnum, IsOptional, IsString } from 'class-validator';
import { VerificationStatus } from '../entities/reference-check.entity';

export class ReviewReferenceCheckDto {
  @IsEnum(VerificationStatus)
  status: VerificationStatus;

  @IsOptional()
  @IsString()
  outcome_notes?: string;
}