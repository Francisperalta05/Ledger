import { Inject, Injectable } from '@nestjs/common';
import { InvalidCredentialsError } from '../domain/auth.errors';
import { USER_REPOSITORY, UserRepository } from '../domain/user.repository';
import {
  AuthResult,
  LOGIN_ATTEMPT_LIMITER,
  LoginAttemptLimiter,
  normalizeEmail,
  PASSWORD_HASHER,
  PasswordHasher,
  TOKEN_ISSUER,
  TokenIssuer,
} from './auth.ports';

export interface LoginCommand {
  email: string;
  password: string;
  clientKey: string;
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_ISSUER) private readonly tokens: TokenIssuer,
    @Inject(LOGIN_ATTEMPT_LIMITER) private readonly limiter: LoginAttemptLimiter,
  ) {}

  async execute(command: LoginCommand): Promise<AuthResult> {
    await this.limiter.assertAllowed(command.clientKey);

    const user = await this.users.findByEmail(normalizeEmail(command.email));
    const valid = user !== null && (await this.hasher.compare(command.password, user.passwordHash));
    if (!user || !valid) {
      await this.limiter.registerFailure(command.clientKey);
      throw new InvalidCredentialsError();
    }

    await this.limiter.reset(command.clientKey);
    const accessToken = await this.tokens.issue({ userId: user.id, email: user.email });
    return { accessToken, user: { id: user.id, email: user.email } };
  }
}
