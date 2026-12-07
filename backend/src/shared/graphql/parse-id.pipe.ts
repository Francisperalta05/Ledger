import { BadRequestException, ParseUUIDPipe } from '@nestjs/common';

export const parseIdPipe = new ParseUUIDPipe({
  exceptionFactory: () => new BadRequestException('El identificador no es válido.'),
});
