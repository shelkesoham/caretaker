import { IsUUID, IsString, IsOptional } from 'class-validator';

export class CreateReferenceCheckDto {
  @IsUUID()
  caretaker_id: string;

  @IsString()
  reference_name: string;

  @IsString()
  reference_relation: string;

  @IsString()
  reference_phone: string;

  @IsOptional()
  @IsString()
  outcome_notes?: string;
}