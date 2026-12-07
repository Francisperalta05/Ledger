import {
  EmailAlreadyRegisteredError,
  InvalidCredentialsError,
  TooManyLoginAttemptsError,
} from '../domain/auth.errors';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';
import { LoginAttemptLimiter, PasswordHasher, TokenIssuer } from './auth.ports';
import { LoginUseCase } from './login.use-case';
import { RegisterUseCase } from './register.use-case';

class InMemoryUsers implements UserRepository {
  readonly users: User[] = [];
  findByEmail(email: string) {
    return Promise.resolve(this.users.find((u) => u.email === email) ?? null);
  }
  create(email: string, passwordHash: string) {
    const user = {
      id: `user-${this.users.length + 1}`,
      email,
      passwordHash,
      createdAt: new Date(),
    };
    this.users.push(user);
    return Promise.resolve(user);
  }
}

const hasher: PasswordHasher = {
  hash: (plain) => Promise.resolve(`hashed:${plain}`),
  compare: (plain, hash) => Promise.resolve(hash === `hashed:${plain}`),
};
const tokens: TokenIssuer = { issue: ({ userId }) => Promise.resolve(`token-for-${userId}`) };

class CountingLimiter implements LoginAttemptLimiter {
  failures = 0;
  constructor(private readonly max = 3) {}
  assertAllowed() {
    return this.failures >= this.max
      ? Promise.reject(new TooManyLoginAttemptsError())
      : Promise.resolve();
  }
  registerFailure() {
    this.failures += 1;
    return Promise.resolve();
  }
  reset() {
    this.failures = 0;
    return Promise.resolve();
  }
}

describe('RegisterUseCase', () => {
  it('crea el usuario con el correo normalizado, guarda el hash y devuelve un token', async () => {
    const users = new InMemoryUsers();
    const result = await new RegisterUseCase(users, hasher, tokens).execute({
      email: '  Ana@Correo.com ',
      password: 'secret123',
    });

    expect(result).toEqual({
      accessToken: 'token-for-user-1',
      user: { id: 'user-1', email: 'ana@correo.com' },
    });
    expect(users.users[0].passwordHash).toBe('hashed:secret123');
  });

  it('rechaza un correo ya registrado', async () => {
    const users = new InMemoryUsers();
    const useCase = new RegisterUseCase(users, hasher, tokens);
    await useCase.execute({ email: 'ana@correo.com', password: 'secret123' });

    await expect(
      useCase.execute({ email: 'ANA@correo.com', password: 'other123' }),
    ).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
  });
});

describe('LoginUseCase', () => {
  const setup = async () => {
    const users = new InMemoryUsers();
    await users.create('ana@correo.com', 'hashed:secret123');
    const limiter = new CountingLimiter();
    return { limiter, useCase: new LoginUseCase(users, hasher, tokens, limiter) };
  };

  it('devuelve un token con credenciales válidas y reinicia el contador', async () => {
    const { useCase, limiter } = await setup();
    limiter.failures = 2;

    const result = await useCase.execute({
      email: 'Ana@correo.com',
      password: 'secret123',
      clientKey: 'ip',
    });

    expect(result.accessToken).toBe('token-for-user-1');
    expect(limiter.failures).toBe(0);
  });

  it.each([
    ['contraseña incorrecta', 'ana@correo.com', 'wrong-pass'],
    ['usuario inexistente', 'nadie@correo.com', 'secret123'],
  ])('rechaza %s con el mismo error y cuenta el intento', async (_case, email, password) => {
    const { useCase, limiter } = await setup();

    await expect(useCase.execute({ email, password, clientKey: 'ip' })).rejects.toBeInstanceOf(
      InvalidCredentialsError,
    );
    expect(limiter.failures).toBe(1);
  });

  it('bloquea al cliente que superó el límite de intentos', async () => {
    const { useCase, limiter } = await setup();
    limiter.failures = 3;

    await expect(
      useCase.execute({ email: 'ana@correo.com', password: 'secret123', clientKey: 'ip' }),
    ).rejects.toBeInstanceOf(TooManyLoginAttemptsError);
  });
});
