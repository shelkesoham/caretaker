import { IsEnum, IsOptional, IsString, IsNumber, ValidateIf } from 'class-validator';
import { SessionEventType } from '../entities/session-event.entity';

export class CreateSessionEventDto {
  @IsEnum(SessionEventType)
  event_type: SessionEventType;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  photo_uri?: string;

  @ValidateIf((o) => o.event_type === SessionEventType.LOCATION_PING)
  @IsNumber()
  latitude?: number;

  @ValidateIf((o) => o.event_type === SessionEventType.LOCATION_PING)
  @IsNumber()
  longitude?: number;
}