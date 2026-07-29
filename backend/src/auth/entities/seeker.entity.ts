import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, JoinColumn } from 'typeorm';
import { Account } from './account.entity';

@Entity({ schema: 'care_seeker', name: 'seekers' })
export class Seeker {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Account)
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @Column({ type: 'varchar', length: 20, default: 'individual' })
  seeker_type: string;

  @Column({ default: false })
  is_nri: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}