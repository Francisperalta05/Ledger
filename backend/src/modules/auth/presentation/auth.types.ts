import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';
import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

@InputType()
export class RegisterInput {
  @Field()
  @IsEmail({}, { message: 'Ingresa un correo válido.' })
  @MaxLength(255)
  email: string;

  @Field()
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  @MaxLength(72, { message: 'La contraseña no puede superar 72 caracteres.' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d)/, {
    message: 'La contraseña debe tener al menos una letra y un número.',
  })
  password: string;
}

@InputType()
export class LoginInput {
  @Field()
  @IsEmail({}, { message: 'Ingresa un correo válido.' })
  email: string;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}

@ObjectType('User')
export class UserType {
  @Field(() => ID)
  id: string;

  @Field()
  email: string;
}

@ObjectType()
export class AuthPayload {
  @Field({ description: 'JWT para enviar como "Authorization: Bearer <token>"' })
  accessToken: string;

  @Field(() => UserType)
  user: UserType;
}
