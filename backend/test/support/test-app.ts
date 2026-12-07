import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import Redis from 'ioredis';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { REDIS_CLIENT } from '../../src/shared/redis/redis.constants';

export interface GqlResponse<T = Record<string, any>> {
  data?: T | null;
  errors?: Array<{ message: string; extensions?: { code?: string } }>;
}

export class TestApp {
  private constructor(readonly app: INestApplication<App>) {}

  static async start(): Promise<TestApp> {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: false });
    await app.init();
    return new TestApp(app);
  }

  get dataSource(): DataSource {
    return this.app.get(DataSource);
  }

  async reset(): Promise<void> {
    await this.dataSource.query('TRUNCATE transactions, accounts, users CASCADE');
    await this.app.get<Redis>(REDIS_CLIENT).flushdb();
  }

  async gql<T = Record<string, any>>(
    query: string,
    variables: Record<string, unknown> = {},
    token?: string,
  ): Promise<GqlResponse<T>> {
    const req = request(this.app.getHttpServer()).post('/graphql');
    if (token) req.set('Authorization', `Bearer ${token}`);
    const res = await req.send({ query, variables });
    return res.body as GqlResponse<T>;
  }

  async registerUser(email: string, password = 'secret123'): Promise<string> {
    const res = await this.gql<{ register: { accessToken: string } }>(
      `mutation($input: RegisterInput!) { register(input: $input) { accessToken } }`,
      { input: { email, password } },
    );
    return res.data!.register.accessToken;
  }

  async createAccount(token: string, name = 'Nómina'): Promise<string> {
    const res = await this.gql<{ createAccount: { id: string } }>(
      `mutation($input: CreateAccountInput!) { createAccount(input: $input) { id } }`,
      { input: { name, type: 'checking', currency: 'DOP' } },
      token,
    );
    return res.data!.createAccount.id;
  }

  async post(
    kind: 'credit' | 'debit',
    token: string,
    input: { accountId: string; amount: number; description?: string; idempotencyKey?: string },
  ): Promise<GqlResponse<Record<string, { id: string; balanceAfter: number }>>> {
    const field = kind === 'credit' ? 'creditAccount' : 'debitAccount';
    return this.gql(
      `mutation($input: TransactionInput!) { ${field}(input: $input) { id type amount balanceAfter createdAt } }`,
      { input },
      token,
    );
  }

  async balanceOf(accountId: string): Promise<number> {
    const [row] = await this.dataSource.query<Array<{ balance: string }>>(
      'SELECT balance FROM accounts WHERE id = $1',
      [accountId],
    );
    return Number(row.balance);
  }

  close(): Promise<void> {
    return this.app.close();
  }
}

export const codeOf = (res: GqlResponse) => res.errors?.[0]?.extensions?.code;
