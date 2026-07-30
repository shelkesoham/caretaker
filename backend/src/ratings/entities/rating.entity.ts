import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, OneToOne } from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity';
import { Seeker } from '../../auth/entities/seeker.entity';
import { Caretaker } from '../../caretakers/entities/caretaker.entity';

@Entity({ schema: 'ops', name: 'ratings' })
export class Rating {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Booking)
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @ManyToOne(() => Seeker)
  @JoinColumn({ name: 'rated_by_seeker_id' })
  rated_by_seeker: Seeker;

  @ManyToOne(() => Caretaker)
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  @Column({ type: 'smallint', nullable: true })
  punctuality_score: number;

  @Column({ type: 'smallint', nullable: true })
  competence_score: number;

  @Column({ type: 'smallint', nullable: true })
  communication_score: number;

  @Column({ type: 'smallint', nullable: true })
  dignity_respect_score: number;

  @Column({ type: 'text', nullable: true })
  comment: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}