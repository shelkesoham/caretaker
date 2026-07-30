import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Seeker } from '../../auth/entities/seeker.entity';
import { CareRecipient } from '../../auth/entities/care-recipient.entity';
import { Caretaker } from '../../caretakers/entities/caretaker.entity';

@Entity({ schema: 'billing', name: 'subscriptions' })
export class Subscription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Seeker)
  @JoinColumn({ name: 'seeker_id' })
  seeker: Seeker;

  @ManyToOne(() => CareRecipient)
  @JoinColumn({ name: 'care_recipient_id' })
  care_recipient: CareRecipient;

  @Column({ type: 'varchar', length: 30 })
  plan_type: string;

  @Column({ type: 'numeric', precision: 5, scale: 1 })
  committed_hours_per_period: number;

  @Column({ type: 'numeric', precision: 4, scale: 2, default: 0.12 })
  discount_pct: number;

  @ManyToOne(() => Caretaker, { nullable: true })
  @JoinColumn({ name: 'dedicated_caretaker_id' })
  dedicated_caretaker: Caretaker;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status: string;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  started_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  cancelled_at: Date;
}