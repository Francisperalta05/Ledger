import { User } from './user';

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  create(email: string, passwordHash: string): Promise<User>;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
