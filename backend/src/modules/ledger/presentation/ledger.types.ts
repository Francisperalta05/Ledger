import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import {
  IsDate,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CentsScalar } from '../../../shared/graphql/cents.scalar';
import { TransactionType } from '../domain/transaction';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../application/list-transactions.use-case';

registerEnumType(TransactionType, {
  name: 'TransactionType',
  description: 'credit suma al saldo; debit lo resta',
});

@ObjectType('Transaction')
export class TransactionObject {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  accountId: string;

  @Field(() => TransactionType)
  type: TransactionType;

  @Field(() => CentsScalar, { description: 'Monto en centavos' })
  amount: number;

  @Field(() => CentsScalar, { description: 'Saldo de la cuenta tras el movimiento, en centavos' })
  balanceAfter: number;

  @Field(() => String, { nullable: true })
  description: string | null;

  @Field()
  createdAt: Date;
}

@InputType()
export class TransactionInput {
  @Field(() => ID)
  @IsUUID('all', { message: 'El identificador de la cuenta no es válido.' })
  accountId: string;

  @Field(() => CentsScalar, { description: 'Monto en centavos, entero mayor que cero' })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  amount: number;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(60, { message: 'La descripción no puede superar 60 caracteres.' })
  description?: string | null;

  @Field(() => String, {
    nullable: true,
    description:
      'Clave única por cuenta: repetir la mutación con la misma clave no duplica el movimiento',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  idempotencyKey?: string | null;
}

@InputType()
export class DateRangeInput {
  @Field({ nullable: true, description: 'Desde (inclusive), fecha ISO 8601' })
  @IsOptional()
  @IsDate()
  from?: Date;

  @Field({ nullable: true, description: 'Hasta (inclusive), fecha ISO 8601' })
  @IsOptional()
  @IsDate()
  to?: Date;
}

@InputType()
export class TransactionFilterInput extends DateRangeInput {
  @Field(() => TransactionType, { nullable: true })
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;
}

@InputType()
export class PageInput {
  @Field(() => Int, {
    nullable: true,
    description: `Por defecto ${DEFAULT_PAGE_SIZE}, máximo ${MAX_PAGE_SIZE}`,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE, { message: `El límite máximo por página es ${MAX_PAGE_SIZE}.` })
  limit?: number;

  @Field(() => Int, {
    nullable: true,
    description: 'Cantidad de elementos a saltar, por defecto 0',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number;
}

@ObjectType()
export class TransactionPage {
  @Field(() => [TransactionObject])
  items: TransactionObject[];

  @Field(() => Int, { description: 'Total de movimientos que cumplen el filtro' })
  total: number;

  @Field()
  hasNextPage: boolean;
}

@ObjectType()
export class AccountSummary {
  @Field(() => ID)
  accountId: string;

  @Field()
  currency: string;

  @Field(() => CentsScalar, { description: 'Saldo actual en centavos' })
  balance: number;

  @Field(() => CentsScalar, { description: 'Suma de todos los créditos en centavos' })
  totalCredits: number;

  @Field(() => CentsScalar, { description: 'Suma de todos los débitos en centavos' })
  totalDebits: number;
}

@ObjectType()
export class BalancePoint {
  @Field({ description: 'Momento del movimiento' })
  at: Date;

  @Field(() => CentsScalar, { description: 'Saldo tras el movimiento, en centavos' })
  balance: number;
}
