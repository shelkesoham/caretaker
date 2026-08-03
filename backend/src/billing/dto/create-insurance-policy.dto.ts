import { IsString, IsOptional, IsUUID, IsNumberString, IsDateString } from 'class-validator';

export class CreateInsurancePolicyDto {
  @IsString()
  covers: string; // 'caretaker' or 'care_recipient'

  @IsOptional()
  @IsUUID()
  caretaker_id?: string;

  @IsOptional()
  @IsUUID()
  related_booking_id?: string;

  @IsOptional()
  @IsString()
  policy_provider?: string;

  @IsOptional()
  @IsString()
  policy_number?: string;

  @IsOptional()
  @IsNumberString()
  coverage_amount?: string;

  @IsOptional()
  @IsDateString()
  effective_from?: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;
}