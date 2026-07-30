import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity';
import { Caretaker } from '../../caretakers/entities/caretaker.entity';

@Entity({ schema: 'ops', name: 'dispatch_attempts' })
export class DispatchAttempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Booking)
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @ManyToOne(() => Caretaker, { nullable: true })
  @JoinColumn({ name: 'candidate_caretaker_id' })
  candidate_caretaker: Caretaker;

  @Column({ type: 'numeric', precision: 4, scale: 1 })
  search_radius_km: number;

  @Column({ type: 'numeric', precision: 6, scale: 3, nullable: true })
  rank_score: number;

  @CreateDateColumn({ type: 'timestamptz' })
  offered_at: Date;

  @Column({ type: 'varchar', length: 20, nullable: true })
  response: string;

  @Column({ default: false })
  escalated_to_ops: boolean;
}