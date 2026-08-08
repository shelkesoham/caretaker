import { IsString, IsOptional, IsBoolean, IsNumber } from 'class-validator';

export class CreateCareRecipientDto {
  @IsString()
  full_name: string;

  @IsOptional()
  @IsString()
  relationship_to_seeker?: string;

  @IsOptional()
  @IsBoolean()
  is_pwd?: boolean;

  @IsOptional()
  @IsString()
  address_line?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;
}