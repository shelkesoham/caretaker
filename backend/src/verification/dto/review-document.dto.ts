import { IsEnum } from 'class-validator';
import { VerificationStatus } from '../entities/reference-check.entity';

export class ReviewDocumentDto {
  @IsEnum(VerificationStatus)
  status: VerificationStatus;
}