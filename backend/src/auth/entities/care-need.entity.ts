import { Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { CareRecipient } from './care-recipient.entity';

@Entity({ schema: 'health', name: 'care_needs' })
export class CareNeed {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => CareRecipient)
  @JoinColumn({ name: 'care_recipient_id' })
  care_recipient: CareRecipient;

  @Column('text', { array: true, nullable: true })
  adl_requirements: string[];

  @Column({ type: 'text', nullable: true })
  mobility_notes: string;

  @Column({ type: 'jsonb', nullable: true })
  medication_reminder_schedule: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  allergies_notes: string;

  @Column({ type: 'text', nullable: true })
  dementia_or_cognitive_notes: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  required_caretaker_tier: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  preferred_caretaker_gender: string;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}