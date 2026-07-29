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

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}