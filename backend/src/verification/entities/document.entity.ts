import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Caretaker } from '../../caretakers/entities/caretaker.entity';
import { Account } from '../../auth/entities/account.entity';

@Entity({ schema: 'verification', name: 'documents' })
export class VerificationDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Caretaker)
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  @Column({ type: 'varchar', length: 50 })
  document_type: string;

  @Column({ type: 'text' })
  storage_uri: string;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: string;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'verified_by' })
  verified_by: Account;

  @Column({ type: 'timestamptz', nullable: true })
  verified_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  next_review_due: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}