import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { AccountRole } from './account.entity';

@Entity({ schema: 'identity', name: 'permissions' })
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: AccountRole })
  role: AccountRole;

  @Column({ type: 'varchar', length: 100 })
  resource: string;

  @Column({ default: false })
  can_read: boolean;

  @Column({ default: false })
  can_write: boolean;
}