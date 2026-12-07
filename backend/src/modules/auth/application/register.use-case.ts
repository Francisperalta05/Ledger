import { Inject, Injectable } from '@nestjs/common';
import { EmailAlreadyRegisteredError } from '../domain/auth.errors';
import { USER_REPOSITORY, UserRepository } from '../domain/user.repository';
import {
  AuthResult,
  normalizeEmail,
  PASSWORD_HASHER,
  PasswordHasher,
  TOKEN_ISSUER,
  TokenIssuer,
} from './auth.ports';

export interface RegisterCommand {
  email: string;
  password: string;
}

@Injectable()
export class RegisterUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_ISSUER) private readonly tokens: TokenIssuer,
  ) {}

  async execute(command: RegisterCommand): Promise<AuthResult> {
    const email = normalizeEmail(command.email);
    if (await this.users.findByEmail(email)) throw new EmailAlreadyRegisteredError();

    const user = await this.users.create(email, await this.hasher.hash(command.password));
    const accessToken = await this.tokens.issue({ userId: user.id, email: user.email });
    return { accessToken, user: { id: user.id, email: user.email } };
  }
}
