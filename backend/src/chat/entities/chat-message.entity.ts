import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ChatConversation } from './chat-conversation.entity';
import { Account } from '../../auth/entities/account.entity';

export type ChatSenderRole = 'family' | 'admin';

@Entity({ schema: 'ops', name: 'chat_messages' })
export class ChatMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ChatConversation)
  @JoinColumn({ name: 'conversation_id' })
  conversation: ChatConversation;

  @ManyToOne(() => Account)
  @JoinColumn({ name: 'sender_account_id' })
  sender: Account;

  // 'family' or 'admin' — which side of the conversation sent this message.
  @Column({ type: 'varchar', length: 10 })
  sender_role: ChatSenderRole;

  @Column({ type: 'text' })
  body: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
