import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { RegisterUseCase } from '../../modules/auth/application/register.use-case';
import { AccountType } from '../../modules/accounts/domain/account';
import { CreateAccountUseCase } from '../../modules/accounts/application/create-account.use-case';
import { USER_REPOSITORY, UserRepository } from '../../modules/auth/domain/user.repository';
import { CreditAccountUseCase } from '../../modules/ledger/application/credit-account.use-case';
import { DebitAccountUseCase } from '../../modules/ledger/application/debit-account.use-case';

const SEED_USER = { email: 'demo@ledger.com', password: 'demo1234' };

// Usuario demo con dos cuentas y algunos movimientos. Si ya existe, no hace nada.
async function seed(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const users = app.get<UserRepository>(USER_REPOSITORY);
    if (await users.findByEmail(SEED_USER.email)) {
      console.log(`El usuario ${SEED_USER.email} ya existe; no se crean datos.`);
      return;
    }

    const { user } = await app.get(RegisterUseCase).execute(SEED_USER);
    const createAccount = app.get(CreateAccountUseCase);
    const credit = app.get(CreditAccountUseCase);
    const debit = app.get(DebitAccountUseCase);
    const userId = user.id;

    const payroll = await createAccount.execute({
      userId,
      name: 'Cuenta de nómina',
      type: AccountType.checking,
      currency: 'DOP',
    });
    await credit.execute({
      userId,
      accountId: payroll.id,
      amount: 6_000_000,
      description: 'Depósito de nómina',
    });
    await debit.execute({
      userId,
      accountId: payroll.id,
      amount: 1_250_000,
      description: 'Pago de alquiler',
    });
    await debit.execute({
      userId,
      accountId: payroll.id,
      amount: 345_050,
      description: 'Supermercado',
    });
    await credit.execute({
      userId,
      accountId: payroll.id,
      amount: 500_000,
      description: 'Transferencia recibida',
    });

    await createAccount.execute({
      userId,
      name: 'Fondo de emergencia',
      type: AccountType.savings,
      currency: 'DOP',
    });

    console.log(`Datos de ejemplo creados. Usuario: ${SEED_USER.email} / ${SEED_USER.password}`);
  } finally {
    await app.close();
  }
}

void seed();
