import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Seeker } from './seeker.entity';
import { Account } from './account.entity';

@Entity({ schema: 'care_seeker', name: 'care_recipients' })
export class CareRecipient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Seeker)
  @JoinColumn({ name: 'seeker_id' })
  seeker: Seeker;

  @Column({ type: 'varchar', length: 255 })
  full_name: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  relationship_to_seeker: string;

  @Column({ type: 'date', nullable: true })
  date_of_birth: Date;

  @Column({ default: false })
  is_pwd: boolean;

  @Column({ default: true })
  is_self_consenting: boolean;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'guardian_account_id' })
  guardian_account: Account;

  @Column({ type: 'text', nullable: true })
  address_line: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string;

  @Column({ type: 'geography', spatialFeatureType: 'Point', srid: 4326, nullable: true })
  location: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}