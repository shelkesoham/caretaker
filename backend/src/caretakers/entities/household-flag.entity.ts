import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Caretaker } from './caretaker.entity';
import { CareRecipient } from '../../auth/entities/care-recipient.entity';
import { Account } from '../../auth/entities/account.entity';

@Entity({ schema: 'caretaker', name: 'household_flags' })
export class HouseholdFlag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Caretaker)
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  @ManyToOne(() => CareRecipient)
  @JoinColumn({ name: 'care_recipient_id' })
  care_recipient: CareRecipient;

  @Column({ type: 'text' })
  reason: string;

  @CreateDateColumn({ type: 'timestamptz' })
  flagged_at: Date;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'reviewed_by_ops' })
  reviewed_by_ops: Account;

  @Column({ type: 'text', nullable: true })
  resolution: string;
}