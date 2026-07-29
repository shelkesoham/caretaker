import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, JoinColumn } from 'typeorm';
import { Account } from './account.entity';

@Entity({ schema: 'care_seeker', name: 'b2b_accounts' })
export class B2bAccount {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Account)
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @Column({ type: 'varchar', length: 30 })
  org_type: string;

  @Column({ type: 'varchar', length: 255 })
  org_name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  billing_contact_email: string;

  @Column({ type: 'date', nullable: true })
  contract_start: Date;

  @Column({ type: 'date', nullable: true })
  contract_end: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}