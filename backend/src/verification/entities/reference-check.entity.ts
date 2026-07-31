import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Caretaker } from '../../caretakers/entities/caretaker.entity';

export enum VerificationStatus {
  PENDING = 'pending',
  CLEARED = 'cleared',
  FAILED = 'failed',
}

@Entity({ schema: 'verification', name: 'reference_checks' })
export class ReferenceCheck {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Caretaker)
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  @Column({ type: 'varchar', length: 255, nullable: true })
  reference_name: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  reference_relation: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  reference_phone: string;

  @Column({ type: 'timestamptz', nullable: true })
  contacted_at: Date;

  @Column({ type: 'text', nullable: true })
  outcome_notes: string;

  @Column({ type: 'enum', enum: VerificationStatus, default: VerificationStatus.PENDING })
  status: VerificationStatus;
}