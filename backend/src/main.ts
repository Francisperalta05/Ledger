import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { WinstonModule } from 'nest-winston';
import { AppModule } from './app.module';
import { Env } from './shared/config/env.validation';
import { winstonOptions } from './shared/logger/winston.config';

const API_DESCRIPTION = `
API de cuentas y ledger. Las operaciones de negocio se exponen por **GraphQL** en \`/graphql\`
(GraphiQL disponible fuera de producción). Esta página documenta los endpoints REST.

**Flujo de autenticación**
1. \`mutation { register(input: { email, password }) { accessToken } }\` o \`login(...)\`.
2. Enviar el token en cada petición: \`Authorization: Bearer <accessToken>\`.
3. Todas las operaciones, salvo \`register\` y \`login\`, responden \`UNAUTHENTICATED\` sin un token válido.
`;

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: WinstonModule.createLogger(winstonOptions()),
  });
  app.enableCors();
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Accounts & Ledger Service')
    .setDescription(API_DESCRIPTION)
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig));

  const port = app.get(ConfigService<Env, true>).get('PORT', { infer: true });
  await app.listen(port);
}

void bootstrap();
