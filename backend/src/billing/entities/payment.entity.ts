import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, JoinColumn } from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity';

@Entity({ schema: 'billing', name: 'payments' })
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Booking)
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  gross_amount: number;

  @Column({ type: 'numeric', precision: 5, scale: 4, default: 0.18 })
  platform_take_rate: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  platform_fee: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  caretaker_payout: number;

  @Column({ type: 'varchar', length: 3, default: 'INR' })
  currency: string;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: string;

  @Column({ type: 'timestamptz', nullable: true })
  paid_at: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}