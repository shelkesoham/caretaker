import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum AccountRole {
  CARE_SEEKER = 'care_seeker',
  CARETAKER = 'caretaker',
  OPS_DISPATCH = 'ops_dispatch',
  OPS_VERIFICATION = 'ops_verification',
  OPS_TRUST_SAFETY = 'ops_trust_safety',
  OPS_SUPPORT = 'ops_support',
  OPS_SUPERADMIN = 'ops_superadmin',
  B2B_HOSPITAL_ADMIN = 'b2b_hospital_admin',
  B2B_FACILITY_MANAGER = 'b2b_facility_manager',
}

@Entity({ schema: 'identity', name: 'accounts' })
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: AccountRole })
  role: AccountRole;

  @Column({ type: 'varchar', length: 20, unique: true })
  phone_number: string;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  full_name: string;

  @Column({ type: 'varchar', length: 10, default: 'en' })
  preferred_language: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}