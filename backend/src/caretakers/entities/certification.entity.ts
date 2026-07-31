import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Caretaker, CaretakerTier } from './caretaker.entity';

@Entity({ schema: 'caretaker', name: 'certifications' })
export class Certification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Caretaker)
  @JoinColumn({ name: 'caretaker_id' })
  caretaker: Caretaker;

  @Column({ type: 'varchar', length: 50 })
  skill_code: string;

  @Column({ type: 'enum', enum: CaretakerTier })
  tier: CaretakerTier;

  @Column({ type: 'varchar', length: 255, nullable: true })
  issuing_body: string;

  @Column({ type: 'timestamptz' })
  certified_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  expires_at: Date;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status: string;
}