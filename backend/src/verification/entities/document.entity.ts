import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Caretaker } from '../../caretakers/entities/caretaker.entity';
import { Account } from '../../auth/entities/account.entity';
import { VerificationStatus } from './reference-check.entity';

export enum DocumentType {
  AADHAAR = 'aadhaar',
  POLICE_CHECK = 'police_check',
}

@Entity({ schema: 'verification', name: 'documents' })
export class VerificationDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Caretaker)
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  @Column({ type: 'enum', enum: DocumentType })
  document_type: DocumentType;

  @Column({ type: 'text' })
  storage_uri: string;

  @Column({ type: 'bytea', nullable: true })
  file_data: Buffer | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  file_name: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  mime_type: string | null;

  @Column({ type: 'enum', enum: VerificationStatus, default: VerificationStatus.PENDING })
  status: VerificationStatus;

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