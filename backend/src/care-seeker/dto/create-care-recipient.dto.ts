import { IsString, IsOptional, IsBoolean, IsNumber, IsArray, IsObject, IsIn, IsDateString } from 'class-validator';

export class CreateCareRecipientDto {
  @IsString()
  full_name: string;

  @IsOptional()
  @IsNumber()
  age?: number;

  @IsOptional()
  @IsString()
  relationship_to_seeker?: string;

  @IsOptional()
  @IsIn(['male', 'female', 'other'])
  gender?: string;

  @IsOptional()
  @IsString()
  profile_photo_url?: string;

  @IsOptional()
  @IsString()
  preferred_language?: string;

  @IsOptional()
  @IsDateString()
  date_of_birth?: string;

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

  // Emergency contact
  @IsOptional()
  @IsString()
  emergency_contact_name?: string;

  @IsOptional()
  @IsString()
  emergency_contact_phone?: string;

  @IsOptional()
  @IsString()
  emergency_contact_relationship?: string;

  @IsOptional()
  @IsString()
  secondary_emergency_contact_name?: string;

  @IsOptional()
  @IsString()
  secondary_emergency_contact_phone?: string;

  @IsOptional()
  @IsString()
  preferred_hospital?: string;

  // Care requirements
  @IsOptional()
  @IsArray()
  care_requirements?: { id: string; label: string }[];

  // Special instructions
  @IsOptional()
  @IsString()
  special_instructions?: string;

  // Food & lifestyle preferences
  @IsOptional()
  @IsObject()
  food_preferences?: {
    diet_type?: string;
    allergies?: string[];
    meal_timings?: {
      breakfast?: string;
      lunch?: string;
      dinner?: string;
    };
    dietary_restrictions?: string;
    food_preferences?: string;
    sleeping_preferences?: string;
    communication_preferences?: string;
  };

  // Home visit info
  @IsOptional()
  @IsObject()
  home_info?: {
    floor_number?: string;
    lift_available?: boolean;
    parking_info?: string;
    entry_instructions?: string;
    doorbell_instructions?: string;
    security_instructions?: string;
    reporting_location?: string;
    accessibility_info?: string;
  };

  // Caretaker preferences
  @IsOptional()
  @IsObject()
  caretaker_preferences?: {
    gender?: string;
    languages?: string[];
    experience_level?: string;
    availability?: string[];
  };
}