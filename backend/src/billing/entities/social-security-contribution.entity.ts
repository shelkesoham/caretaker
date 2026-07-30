import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Caretaker } from '../../caretakers/entities/caretaker.entity';

@Entity({ schema: 'billing', name: 'social_security_contributions' })
export class SocialSecurityContribution {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Caretaker)
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  @Column({ type: 'date' })
  period_start: Date;

  @Column({ type: 'date' })
  period_end: Date;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  contribution_amount: number;

  @Column({ type: 'varchar', length: 30, nullable: true })
  benefit_type: string;

  @Column({ type: 'timestamptz', nullable: true })
  filed_at: Date;
}