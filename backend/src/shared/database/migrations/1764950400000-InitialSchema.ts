import { MigrationInterface, QueryRunner } from 'typeorm';

// Esquema inicial. Los CHECK y el trigger son una segunda defensa por si el código falla.
export class InitialSchema1764950400000 implements MigrationInterface {
  name = 'InitialSchema1764950400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE account_type AS ENUM ('checking', 'savings')`);
    await queryRunner.query(`CREATE TYPE account_status AS ENUM ('active', 'closed')`);
    await queryRunner.query(`CREATE TYPE transaction_type AS ENUM ('credit', 'debit')`);

    await queryRunner.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email varchar(255) NOT NULL,
        password_hash varchar(255) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_users_email UNIQUE (email)
      )`);

    await queryRunner.query(`
      CREATE TABLE accounts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        name varchar(60) NOT NULL,
        type account_type NOT NULL,
        currency varchar(3) NOT NULL,
        balance bigint NOT NULL DEFAULT 0,
        status account_status NOT NULL DEFAULT 'active',
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT chk_accounts_balance_non_negative CHECK (balance >= 0)
      )`);
    await queryRunner.query(`CREATE INDEX idx_accounts_user_id ON accounts (user_id)`);

    // created_at usa clock_timestamp(): se toma al insertar (después del bloqueo de la cuenta),
    // así el orden por fecha coincide con el orden en que se aplicaron los movimientos.
    await queryRunner.query(`
      CREATE TABLE transactions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
        type transaction_type NOT NULL,
        amount bigint NOT NULL,
        balance_after bigint NOT NULL,
        description varchar(60),
        idempotency_key varchar(100),
        created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        CONSTRAINT chk_transactions_amount_positive CHECK (amount > 0),
        CONSTRAINT chk_transactions_balance_after_non_negative CHECK (balance_after >= 0),
        CONSTRAINT uq_transactions_account_idempotency_key UNIQUE (account_id, idempotency_key)
      )`);
    await queryRunner.query(
      `CREATE INDEX idx_transactions_account_created ON transactions (account_id, created_at DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_transactions_account_type_created ON transactions (account_id, type, created_at DESC)`,
    );

    // Ledger append-only: ninguna transacción se edita ni se borra.
    await queryRunner.query(`
      CREATE FUNCTION prevent_transaction_mutation() RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'transactions are immutable';
      END;
      $$ LANGUAGE plpgsql`);
    await queryRunner.query(`
      CREATE TRIGGER trg_transactions_immutable
      BEFORE UPDATE OR DELETE ON transactions
      FOR EACH ROW EXECUTE FUNCTION prevent_transaction_mutation()`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TRIGGER trg_transactions_immutable ON transactions`);
    await queryRunner.query(`DROP FUNCTION prevent_transaction_mutation`);
    await queryRunner.query(`DROP TABLE transactions`);
    await queryRunner.query(`DROP TABLE accounts`);
    await queryRunner.query(`DROP TABLE users`);
    await queryRunner.query(`DROP TYPE transaction_type`);
    await queryRunner.query(`DROP TYPE account_status`);
    await queryRunner.query(`DROP TYPE account_type`);
  }
}
