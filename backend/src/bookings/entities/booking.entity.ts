import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Seeker } from '../../auth/entities/seeker.entity';
import { CareRecipient } from '../../auth/entities/care-recipient.entity';
import { Caretaker, CaretakerTier } from '../../caretakers/entities/caretaker.entity';
import { B2bAccount } from '../../auth/entities/b2b-account.entity';

export enum BookingStatus {
  REQUESTED = 'requested',
  MATCHING = 'matching',
  MATCHED = 'matched',
  NO_MATCH_ESCALATED = 'no_match_escalated',
  EN_ROUTE = 'en_route',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  NO_SHOW = 'no_show',
  EMERGENCY_ESCALATED = 'emergency_escalated',
}

export enum BookingType {
  INSTANT = 'instant',
  SCHEDULED = 'scheduled',
  RECURRING_PLAN = 'recurring_plan',
  B2B_DISPATCH = 'b2b_dispatch',
}

@Entity({ schema: 'ops', name: 'bookings' })
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Seeker)
  @JoinColumn({ name: 'seeker_id' })
  seeker: Seeker;

  @ManyToOne(() => CareRecipient)
  @JoinColumn({ name: 'care_recipient_id' })
  care_recipient: CareRecipient;

  @ManyToOne(() => Caretaker, { nullable: true })
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  @Column({ type: 'enum', enum: BookingType, default: BookingType.INSTANT })
  booking_type: BookingType;

  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.REQUESTED })
  status: BookingStatus;

  @Column({ type: 'enum', enum: CaretakerTier })
  required_tier: CaretakerTier;

  @CreateDateColumn({ type: 'timestamptz' })
  requested_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  scheduled_start: Date;

  @Column({ type: 'timestamptz', nullable: true })
  matched_at: Date;

  @Column({ type: 'int', default: 45 })
  dispatch_sla_minutes: number;

  @Column({ type: 'timestamptz', nullable: true })
  session_start: Date;

  @Column({ type: 'timestamptz', nullable: true })
  session_end: Date;

  @Column({ type: 'numeric', precision: 4, scale: 1, nullable: true })
  duration_hours: number;

  @Column({ default: false })
  is_surge: boolean;

  @ManyToOne(() => B2bAccount, { nullable: true })
  @JoinColumn({ name: 'b2b_account_id' })
  b2b_account: B2bAccount;

  @Column({ type: 'text', nullable: true })
  cancellation_reason: string;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  created_at: Date;
}