import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user';
import { requestFrom } from './jwt-auth.guard';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const user = requestFrom(context).user;
    if (!user) throw new UnauthorizedException();
    return user;
  },
);
