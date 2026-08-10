import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { CareRecipient } from '../../auth/entities/care-recipient.entity';
import { Caretaker } from '../../caretakers/entities/caretaker.entity';
import { Account } from '../../auth/entities/account.entity';

/**
 * A Family <-> Admin support conversation. Keyed by (care_recipient, caretaker):
 * the thread is *about* one care recipient (admin sees the recipient's name as the
 * title) and tied to the specific caretaker the family is raising a concern about.
 */
@Entity({ schema: 'ops', name: 'chat_conversations' })
export class ChatConversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => CareRecipient)
  @JoinColumn({ name: 'care_recipient_id' })
  care_recipient: CareRecipient;

  @ManyToOne(() => Caretaker, { nullable: true })
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  // The family account (a care_seeker) that owns / opened the thread.
  @ManyToOne(() => Account)
  @JoinColumn({ name: 'family_account_id' })
  family_account: Account;

  @Column({ type: 'varchar', length: 20, default: 'open' })
  status: string;

  @Column({ type: 'text', nullable: true })
  subject: string;

  @Column({ type: 'timestamptz', nullable: true })
  last_message_at: Date;

  // Per-side read cursors, used to compute unread counts on each app.
  @Column({ type: 'timestamptz', nullable: true })
  family_last_read_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  admin_last_read_at: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
