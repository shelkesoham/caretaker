import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity';
import { Caretaker } from '../../caretakers/entities/caretaker.entity';

@Entity({ schema: 'billing', name: 'insurance_policies' })
export class InsurancePolicy {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20 })
  covers: string;

  @ManyToOne(() => Caretaker, { nullable: true })
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  @ManyToOne(() => Booking, { nullable: true })
  @JoinColumn({ name: 'related_booking_id' })
  related_booking: Booking;

  @Column({ type: 'varchar', length: 100, nullable: true })
  policy_provider: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  policy_number: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true })
  coverage_amount: number;

  @Column({ type: 'date', nullable: true })
  effective_from: Date;

  @Column({ type: 'date', nullable: true })
  effective_to: Date;
}