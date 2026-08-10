import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Seeker } from './seeker.entity';
import { Account } from './account.entity';

export interface CareRequirement {
  id: string;
  label: string;
}

export interface FoodPreferences {
  diet_type?: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian';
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
}

export interface HomeInfo {
  floor_number?: string;
  lift_available?: boolean;
  parking_info?: string;
  entry_instructions?: string;
  doorbell_instructions?: string;
  security_instructions?: string;
  reporting_location?: string;
  accessibility_info?: string;
}

export interface CaretakerPreferences {
  gender?: 'male' | 'female' | 'no_preference';
  languages?: string[];
  experience_level?: 'any' | 'experienced';
  availability?: ('day' | 'night')[];
}

@Entity({ schema: 'care_seeker', name: 'care_recipients' })
export class CareRecipient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Seeker)
  @JoinColumn({ name: 'seeker_id' })
  seeker: Seeker;

  @Column({ type: 'varchar', length: 255 })
  full_name: string;

  @Column({ type: 'integer', nullable: true })
  age: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  relationship_to_seeker: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  gender: string;

  @Column({ type: 'text', nullable: true })
  profile_photo_url: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  preferred_language: string;

  @Column({ type: 'date', nullable: true })
  date_of_birth: Date;

  @Column({ default: false })
  is_pwd: boolean;

  @Column({ default: true })
  is_self_consenting: boolean;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'guardian_account_id' })
  guardian_account: Account;

  @Column({ type: 'text', nullable: true })
  address_line: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string;

  @Column({ type: 'geography', spatialFeatureType: 'Point', srid: 4326, nullable: true })
  location: string;

  // Emergency contact
  @Column({ type: 'varchar', length: 255, nullable: true })
  emergency_contact_name: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  emergency_contact_phone: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  emergency_contact_relationship: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  secondary_emergency_contact_name: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  secondary_emergency_contact_phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  preferred_hospital: string;

  // Care requirements
  @Column({ type: 'jsonb', nullable: true })
  care_requirements: CareRequirement[];

  // Special instructions
  @Column({ type: 'text', nullable: true })
  special_instructions: string;

  // Food & lifestyle preferences
  @Column({ type: 'jsonb', nullable: true })
  food_preferences: FoodPreferences;

  // Home visit info
  @Column({ type: 'jsonb', nullable: true })
  home_info: HomeInfo;

  // Caretaker preferences
  @Column({ type: 'jsonb', nullable: true })
  caretaker_preferences: CaretakerPreferences;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}