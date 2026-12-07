import { Field, ID, InputType, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import { IsEnum, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { CentsScalar } from '../../../shared/graphql/cents.scalar';
import { AccountStatus, AccountType } from '../domain/account';

registerEnumType(AccountType, { name: 'AccountType', description: 'Corriente o ahorros' });
registerEnumType(AccountStatus, { name: 'AccountStatus' });

@ObjectType('Account')
export class AccountObject {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field(() => AccountType)
  type: AccountType;

  @Field({ description: 'Código ISO 4217, por ejemplo DOP o USD' })
  currency: string;

  @Field(() => CentsScalar, { description: 'Saldo en centavos' })
  balance: number;

  @Field(() => AccountStatus)
  status: AccountStatus;

  @Field()
  createdAt: Date;
}

@InputType()
export class CreateAccountInput {
  @Field()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: 'Ingresa el nombre de la cuenta.' })
  @MaxLength(60, { message: 'El nombre no puede superar 60 caracteres.' })
  name: string;

  @Field(() => AccountType)
  @IsEnum(AccountType, { message: 'Selecciona el tipo de cuenta.' })
  type: AccountType;

  @Field({ description: 'Código ISO 4217 de 3 letras, por ejemplo DOP' })
  @Matches(/^[A-Za-z]{3}$/, { message: 'La moneda debe ser un código de 3 letras.' })
  currency: string;
}
