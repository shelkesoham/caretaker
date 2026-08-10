import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, JoinColumn } from 'typeorm';
import { Account } from '../../auth/entities/account.entity';

export enum CaretakerTier {
  TIER_1 = 'tier_1_companionship',
  TIER_2 = 'tier_2_adl_mobility',
  TIER_3 = 'tier_3_specialized',
}

export enum AvailabilityStatus {
  ONLINE = 'online',
  ON_BOOKING = 'on_booking',
  OFFLINE = 'offline',
}

export interface AvailabilitySlot {
  day: string;
  available: boolean;
  start_time?: string;
  end_time?: string;
}

export interface LanguageSkill {
  language: string;
  proficiency: 'fluent' | 'intermediate' | 'basic';
}

export interface ExperienceDetail {
  type: string;
  years?: number;
  description?: string;
}

@Entity({ schema: 'caretaker', name: 'caretakers' })
export class Caretaker {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Account)
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @Column({ type: 'enum', enum: CaretakerTier, default: CaretakerTier.TIER_1 })
  current_tier: CaretakerTier;

  @Column({ type: 'text', nullable: true })
  bio: string;

  @Column({ type: 'numeric', precision: 4, scale: 1, nullable: true })
  years_experience: number;

  @Column({ type: 'enum', enum: AvailabilityStatus, default: AvailabilityStatus.OFFLINE })
  current_status: AvailabilityStatus;

  @Column({ type: 'geography', spatialFeatureType: 'Point', srid: 4326, nullable: true })
  current_location: string;

  @Column({ type: 'timestamptz', nullable: true })
  location_updated_at: Date;

  @Column({ default: false })
  is_verified: boolean;

  @Column({ type: 'numeric', precision: 3, scale: 2, default: 0 })
  overall_rating: number;

  @Column({ type: 'int', default: 0 })
  idle_time_minutes_7d: number;

  // Basic profile
  @Column({ type: 'integer', nullable: true })
  age: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  gender: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  preferred_language: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'text', nullable: true })
  profile_photo_url: string;

  // Emergency contact
  @Column({ type: 'varchar', length: 255, nullable: true })
  emergency_contact_name: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  emergency_contact_relationship: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  emergency_contact_phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  secondary_emergency_contact_name: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  secondary_emergency_contact_phone: string;

  // Education & qualifications
  @Column({ type: 'varchar', length: 100, nullable: true })
  highest_education: string;

  @Column({ type: 'jsonb', nullable: true })
  certifications: { type: string; name: string; verified: boolean }[];

  @Column({ type: 'boolean', default: false })
  first_aid_certified: boolean;

  @Column({ type: 'boolean', default: false })
  cpr_certified: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  nursing_qualification: string;

  @Column({ type: 'text', nullable: true })
  other_training: string;

  // Experience
  @Column({ type: 'jsonb', nullable: true })
  experience_details: ExperienceDetail[];

  @Column({ type: 'text', nullable: true })
  previous_employers: string;

  @Column({ type: 'text', nullable: true })
  previous_responsibilities: string;

  @Column({ type: 'boolean', default: false })
  hospital_experience: boolean;

  @Column({ type: 'boolean', default: false })
  home_care_experience: boolean;

  @Column({ type: 'boolean', default: false })
  elderly_care_experience: boolean;

  @Column({ type: 'boolean', default: false })
  post_treatment_experience: boolean;

  // Skills
  @Column({ type: 'jsonb', nullable: true })
  care_skills: string[];

  @Column({ type: 'jsonb', nullable: true })
  additional_skills: string[];

  // Availability
  @Column({ type: 'jsonb', nullable: true })
  availability: AvailabilitySlot[];

  @Column({ type: 'varchar', length: 20, nullable: true })
  availability_type: 'full_time' | 'part_time' | null;

  @Column({ type: 'boolean', default: false })
  one_time_jobs: boolean;

  @Column({ type: 'boolean', default: false })
  recurring_jobs: boolean;

  @Column({ type: 'boolean', default: false })
  day_shift: boolean;

  @Column({ type: 'boolean', default: false })
  night_shift: boolean;

  @Column({ type: 'int', nullable: true })
  max_hours_per_day: number;

  // Languages
  @Column({ type: 'jsonb', nullable: true })
  languages: LanguageSkill[];

  // Care preferences
  @Column({ type: 'jsonb', nullable: true })
  care_preferences: string[];

  @Column({ type: 'varchar', length: 20, nullable: true })
  recipient_gender_preference: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}