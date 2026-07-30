import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity';
import { Account } from '../../auth/entities/account.entity';

export enum IncidentSeverity {
  LEVEL_1_GENERAL = 'level_1_general',
  LEVEL_2_QUALITY_DISPUTE = 'level_2_quality_dispute',
  LEVEL_3_SAFETY_EMERGENCY = 'level_3_safety_emergency',
}

@Entity({ schema: 'ops', name: 'incidents' })
export class Incident {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Booking, { nullable: true })
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @ManyToOne(() => Account)
  @JoinColumn({ name: 'reported_by_account_id' })
  reported_by: Account;

  @Column({ type: 'enum', enum: IncidentSeverity })
  severity: IncidentSeverity;

  @Column({ type: 'varchar', length: 50, nullable: true })
  category: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 20, default: 'open' })
  status: string;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'assigned_to_ops_id' })
  assigned_to_ops: Account;

  @Column({ type: 'text', nullable: true })
  resolution_notes: string;

  @CreateDateColumn({ type: 'timestamptz' })
  reported_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  resolved_at: Date;
}