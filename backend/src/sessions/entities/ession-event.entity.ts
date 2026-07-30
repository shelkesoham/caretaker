import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity';

@Entity({ schema: 'ops', name: 'session_events' })
export class SessionEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Booking)
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @Column({ type: 'varchar', length: 30 })
  event_type: string;

  @CreateDateColumn({ type: 'timestamptz' })
  event_time: Date;

  @Column({ type: 'geography', spatialFeatureType: 'Point', srid: 4326, nullable: true })
  location: string;

  @Column({ type: 'text', nullable: true })
  photo_uri: string;

  @Column({ type: 'text', nullable: true })
  note: string;
}