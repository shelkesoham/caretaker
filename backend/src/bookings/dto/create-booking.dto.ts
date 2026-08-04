import { IsUUID, IsEnum, IsOptional, IsNumber, IsBoolean, Min } from 'class-validator';
import { CaretakerTier } from '../../caretakers/entities/caretaker.entity';
import { BookingType } from '../entities/booking.entity';

export class CreateBookingDto {
  @IsUUID()
  seeker_id: string;

  @IsUUID()
  care_recipient_id: string;

  @IsEnum(CaretakerTier)
  required_tier: CaretakerTier;

  @IsOptional()
  @IsEnum(BookingType)
  booking_type?: BookingType;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  duration_hours?: number;

  @IsOptional()
  @IsBoolean()
  is_surge?: boolean;
}
