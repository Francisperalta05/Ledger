import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { Request } from 'express';
import { Public } from '../../../shared/security/public.decorator';
import { LoginUseCase } from '../application/login.use-case';
import { RegisterUseCase } from '../application/register.use-case';
import { AuthPayload, LoginInput, RegisterInput } from './auth.types';

@Resolver()
export class AuthResolver {
  constructor(
    private readonly registerUseCase: RegisterUseCase,
    private readonly loginUseCase: LoginUseCase,
  ) {}

  @Public()
  @Mutation(() => AuthPayload, { description: 'Crea un usuario y devuelve su token' })
  register(@Args('input') input: RegisterInput): Promise<AuthPayload> {
    return this.registerUseCase.execute(input);
  }

  @Public()
  @Mutation(() => AuthPayload, { description: 'Autentica al usuario y devuelve su token' })
  login(@Args('input') input: LoginInput, @Context('req') req: Request): Promise<AuthPayload> {
    return this.loginUseCase.execute({ ...input, clientKey: req.ip ?? 'unknown' });
  }
}
