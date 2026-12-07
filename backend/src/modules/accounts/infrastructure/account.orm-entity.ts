import { Column, Entity, PrimaryColumn } from 'typeorm';
import { bigintTransformer } from '../../../shared/database/bigint.transformer';
import { AccountStatus, AccountType } from '../domain/account';

@Entity('accounts')
export class AccountOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 60 })
  name: string;

  @Column({ type: 'enum', enum: AccountType, enumName: 'account_type' })
  type: AccountType;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  @Column({ type: 'bigint', transformer: bigintTransformer })
  balance: number;

  @Column({ type: 'enum', enum: AccountStatus, enumName: 'account_status' })
  status: AccountStatus;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
