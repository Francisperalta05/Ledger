import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { TokenIssuer } from '../application/auth.ports';

export interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class JwtTokenIssuer implements TokenIssuer {
  constructor(private readonly jwt: JwtService) {}

  issue({ userId, email }: { userId: string; email: string }): Promise<string> {
    return this.jwt.signAsync<JwtPayload>({ sub: userId, email });
  }
}
