import { cacheKeys } from '../../../shared/cache/cache.port';
import { InMemoryAccountRepository, InMemoryCache } from '../../../test-utils/in-memory';
import { Account, AccountStatus, AccountType } from '../domain/account';
import { AccountNotFoundError } from '../domain/account.errors';
import { CreateAccountUseCase } from './create-account.use-case';
import { GetAccountUseCase } from './get-account.use-case';
import { ListMyAccountsUseCase } from './list-my-accounts.use-case';

const open = (userId: string, name = 'Nómina') =>
  Account.open({ userId, name, type: AccountType.checking, currency: 'DOP' });

describe('CreateAccountUseCase', () => {
  it('abre una cuenta activa con saldo cero para el usuario', async () => {
    const repo = new InMemoryAccountRepository();

    const account = await new CreateAccountUseCase(repo).execute({
      userId: 'u1',
      name: '  Ahorros  ',
      type: AccountType.savings,
      currency: 'usd',
    });

    expect(account).toMatchObject({
      userId: 'u1',
      name: 'Ahorros',
      type: AccountType.savings,
      currency: 'USD',
      balance: 0,
      status: AccountStatus.active,
    });
    expect(repo.rows.get(account.id)).toBeDefined();
  });
});

describe('ListMyAccountsUseCase', () => {
  it('devuelve solo las cuentas del usuario', async () => {
    const repo = new InMemoryAccountRepository();
    const mine = repo.seed(open('u1'));
    repo.seed(open('u2'));

    const accounts = await new ListMyAccountsUseCase(repo).execute('u1');

    expect(accounts.map((a) => a.id)).toEqual([mine.id]);
  });
});

describe('GetAccountUseCase', () => {
  it('lee de la base, guarda en caché y luego responde desde la caché', async () => {
    const repo = new InMemoryAccountRepository();
    const cache = new InMemoryCache();
    const account = repo.seed(open('u1'));
    const useCase = new GetAccountUseCase(repo, cache);

    const first = await useCase.execute('u1', account.id);
    repo.rows.delete(account.id); // si volviera a la base, fallaría
    const second = await useCase.execute('u1', account.id);

    expect(cache.store.has(cacheKeys.account('u1', account.id))).toBe(true);
    expect(second).toEqual(first);
    expect(second.createdAt).toBeInstanceOf(Date);
  });

  it('no deja ver la cuenta de otro usuario', async () => {
    const repo = new InMemoryAccountRepository();
    const account = repo.seed(open('u1'));

    await expect(
      new GetAccountUseCase(repo, new InMemoryCache()).execute('u2', account.id),
    ).rejects.toBeInstanceOf(AccountNotFoundError);
  });
});
