import { IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class FindNearbyDto {
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  // Optional override; defaults to the dispatch search radius (5000m) in the service.
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50000)
  radius_meters?: number;

  // Optional tier filter, e.g. 'tier_1_companionship'.
  @IsOptional()
  @IsString()
  tier?: string;
}
