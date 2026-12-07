import { Account } from './account';

export interface AccountRepository {
  findByIdForUser(id: string, userId: string): Promise<Account | null>;
  findAllByUser(userId: string): Promise<Account[]>;
  /**
   * Lee la cuenta con bloqueo exclusivo (SELECT ... FOR UPDATE).
   * Solo tiene sentido dentro de una transacción de base de datos.
   */
  findByIdForUserForUpdate(id: string, userId: string): Promise<Account | null>;
  insert(account: Account): Promise<void>;
  updateBalance(account: Account): Promise<void>;
}

export const ACCOUNT_REPOSITORY = Symbol('ACCOUNT_REPOSITORY');
