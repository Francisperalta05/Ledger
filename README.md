# Accounts & Ledger Service

Prueba técnica para Qik Banco Digital. Es una app para crear cuentas, registrar créditos y débitos (de forma atómica), ver los movimientos con filtros y paginación, y consultar un resumen del balance.

- Backend: NestJS, GraphQL (Apollo, code-first), TypeORM, PostgreSQL, Redis, JWT, Swagger y Winston.
- Frontend: Expo con React Native, TypeScript, React Navigation y Apollo Client.
- Pruebas: Jest y Supertest contra un PostgreSQL real en el backend; Jest y React Testing Library en el frontend.

```text
Ledger-Fullstack/
├── docker-compose.yml       PostgreSQL 16 y Redis 7
├── docker/init-test-db.sql  crea la base ledger_test para las pruebas de integración
├── backend/                 API NestJS
└── frontend/                app Expo / React Native
```

## Cómo está armado

### Backend

Es un monolito con tres módulos (`auth`, `accounts` y `ledger`). Cada uno se divide en capas, y las dependencias apuntan hacia el dominio:

```text
src/modules/<módulo>/
├── domain/          entidades, reglas, errores y puertos de repositorio
├── application/     un caso de uso por operación
├── infrastructure/  TypeORM, bcrypt, JWT, Redis
└── presentation/    resolvers, DTOs y guard JWT
src/shared/          config, base de datos y migraciones, Redis, logger, errores, health check
```

Lo que más pesa en el diseño:

- Cada resolver solo llama a un caso de uso. Las reglas viven en el dominio (`Account`, `Money`).
- Crédito y débito pasan por `PostTransactionUseCase`, que abre una transacción y lee la cuenta con `SELECT ... FOR UPDATE`. Así dos operaciones sobre la misma cuenta se ejecutan una tras otra.
- La tabla `transactions` solo se inserta: tiene un trigger que impide `UPDATE` y `DELETE`, y cada fila guarda el `balance_after`.
- La base también se defiende sola: `CHECK (balance >= 0)`, `CHECK (amount > 0)` y `UNIQUE (account_id, idempotency_key)`.
- El saldo que decide un débito siempre sale de PostgreSQL con bloqueo, nunca de Redis.
- Los errores de negocio llevan un código estable en `extensions.code`, y un filtro los traduce a GraphQL.

Redis se usa para dos cosas: caché de lectura de `account` y `accountSummary` (30 s, se invalida en cada movimiento) y el contador de intentos fallidos de login por IP. Si Redis falla, las lecturas siguen yendo a PostgreSQL.

### Frontend

```text
src/
├── domain/      tipos, dinero, fechas, validaciones y mensajes de error
├── data/        cliente Apollo, operaciones GraphQL, sesión en expo-secure-store
├── hooks/       useLogin, useAccounts, useCredit, useDebit, useTransactions...
├── components/  atoms, molecules y organisms
├── screens/     login, registro, cuentas, detalle, nuevo movimiento y movimientos
├── navigation/  stack de React Navigation
└── theme/       colores, tipografía, espaciado
```

Las pantallas manejan los estados de carga (skeletons), vacío, error con reintento, éxito, saldo insuficiente y sin conexión. Además:

- La caché de Apollo se invalida después de cada movimiento.
- Sin conexión se muestran los datos en caché y se bloquean las mutaciones.
- El `idempotencyKey` se genera solo, así que reintentar tras un corte de red no duplica el movimiento.

### Lo que dejé fuera

Event Sourcing, CQRS completo, microservicios, DDD táctico completo y Redux. Para este alcance eran demasiado. El ledger append-only con `balanceAfter` ya permite reconstruir el historial, y el estado del servidor vive en la caché de Apollo.

### Decisiones que tomé

- Paginación por offset (`limit` 20 por defecto, máximo 100), con `total` y `hasNextPage`.
- Los montos van en centavos, como enteros. En GraphQL usan el escalar `Cents`.
- Un monto no entero o no positivo responde `INVALID_AMOUNT`; si ni siquiera es un número, `VALIDATION_ERROR`.
- El login fallido responde `UNAUTHENTICATED`, sea por correo inexistente o por contraseña incorrecta.
- El límite de login es de 5 intentos fallidos por IP en 15 minutos. Se configura con `LOGIN_MAX_ATTEMPTS` y `LOGIN_WINDOW_SECONDS`.
- Reusar un `idempotencyKey` con otro tipo o monto da `VALIDATION_ERROR`.
- La contraseña pide mínimo 8 caracteres, con al menos una letra y un número.
- La fecha del movimiento es `clock_timestamp()` al insertar, después del bloqueo, para que el orden por fecha coincida con el orden real.
- Apollo Server 5 ya no trae Playground, así que fuera de producción se usa GraphiQL en `/graphql`.
- Las cuentas no tienen número propio: en la app se muestran los últimos 4 caracteres del id.
- El usuario solo tiene correo, así que el saludo usa la primera parte del correo.
- Existen cuentas cerradas en el modelo, pero no hay mutación para cerrarlas porque no estaba en la API pedida.
- `balanceHistory` está en la API (máximo 500 puntos) pero la app no tiene pantalla para mostrarlo.

## Requisitos

- Node.js 24 (NestJS 12 es solo ESM y Jest lo carga con `--experimental-vm-modules`) y npm 11.
- Docker con Docker Compose.
- Para la app: Expo Go en un dispositivo, o un simulador de iOS (Xcode) o un emulador de Android.

## Puesta en marcha

### 1. PostgreSQL y Redis

```bash
docker compose up -d
```

La primera vez, `docker/init-test-db.sql` crea también la base `ledger_test`. Si el volumen ya existía, créala a mano:

```bash
docker exec ledger-postgres createdb -U ledger ledger_test
```

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run migration:run
npm run seed          # opcional: usuario demo@ledger.com / demo1234 con dos cuentas
npm run start:dev
```

- GraphQL y GraphiQL: http://localhost:3000/graphql
- Swagger: http://localhost:3000/api/docs
- Salud: http://localhost:3000/health

Variables del `.env`:

| Variable | Para qué |
| --- | --- |
| `PORT` | Puerto de la API (3000) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión a PostgreSQL |
| `REDIS_HOST`, `REDIS_PORT` | Conexión a Redis |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Firma y vigencia del token (1h) |
| `CACHE_TTL_SECONDS` | TTL de la caché de lectura (30) |
| `LOGIN_MAX_ATTEMPTS`, `LOGIN_WINDOW_SECONDS` | Opcionales, límite de login |

Si falta una variable obligatoria o tiene un valor inválido, la app no arranca.

### 3. App móvil

```bash
cd frontend
cp .env.example .env
npm install
npx expo start
```

`EXPO_PUBLIC_API_URL` apunta al endpoint GraphQL:

- Simulador de iOS: `http://localhost:3000/graphql`
- Emulador de Android: `http://10.0.2.2:3000/graphql`
- Dispositivo físico: `http://<IP-de-tu-computadora>:3000/graphql`

## Pruebas

### Backend

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas unitarias de los casos de uso, con repositorios en memoria |
| `npm run test:cov` | Lo mismo con cobertura |
| `npm run test:e2e` | Integración con Supertest contra PostgreSQL y Redis reales (hay que tener `docker compose up -d`) |
| `npm run lint`, `npm run build` | ESLint con Prettier y compilación |

Las unitarias cubren créditos y débitos (incluido el débito igual al saldo y el que lo supera por un centavo), montos inválidos, cuenta cerrada o ajena, idempotencia, paginación, filtros, resumen, registro y login con límite de intentos.

Las de integración (`test/`) cubren:

- El flujo completo por la API: registro, login, JWT, cuentas, movimientos, filtros, paginación e invalidación de caché.
- Concurrencia: 20 débitos simultáneos con saldo para 10 (se aceptan exactamente 10 y el saldo queda en 0), 40 operaciones mezcladas en paralelo y la misma `idempotencyKey` enviada a la vez.
- Atomicidad: si falla el guardado del movimiento, el saldo no cambia; y la base rechaza saldos negativos y la edición o borrado de movimientos.

### Frontend

| Comando | Qué hace |
| --- | --- |
| `npm test` | Jest y React Testing Library con la API simulada |
| `npm run test:cov` | Con cobertura |
| `npm run lint`, `npm run typecheck` | ESLint y TypeScript |

Cubren el dominio (dinero, fechas, errores), la capa de datos, los hooks, los componentes y las seis pantallas en sus distintos estados.

## Ejemplos GraphQL

Todas las operaciones, menos `register` y `login`, necesitan el header `Authorization: Bearer <accessToken>`. Los montos van en centavos: `1250000` es RD$ 12,500.00.

```graphql
mutation {
  register(input: { email: "ana@correo.com", password: "secret123" }) {
    accessToken
    user { id email }
  }
}

mutation {
  login(input: { email: "demo@ledger.com", password: "demo1234" }) { accessToken }
}

mutation {
  createAccount(input: { name: "Cuenta de nómina", type: checking, currency: "DOP" }) {
    id name type currency balance status
  }
}

query { myAccounts { id name type currency balance } }

query { account(id: "<accountId>") { id name balance status } }

mutation {
  creditAccount(input: {
    accountId: "<accountId>", amount: 1250000,
    description: "Depósito de nómina", idempotencyKey: "pago-2026-12-05"
  }) { id type amount balanceAfter createdAt }
}

mutation {
  debitAccount(input: { accountId: "<accountId>", amount: 345050, description: "Supermercado" }) {
    id amount balanceAfter
  }
}

query {
  transactions(
    accountId: "<accountId>"
    filter: { type: debit, from: "2026-11-01T00:00:00Z", to: "2026-12-05T23:59:59Z" }
    page: { limit: 20, offset: 0 }
  ) {
    total
    hasNextPage
    items { id type amount balanceAfter description createdAt }
  }
}

query { accountSummary(accountId: "<accountId>") { balance totalCredits totalDebits currency } }

query { balanceHistory(accountId: "<accountId>") { at balance } }
```

Un débito mayor que el saldo responde:

```json
{
  "errors": [{
    "message": "Saldo insuficiente. El monto supera tu saldo disponible.",
    "path": ["debitAccount"],
    "extensions": { "code": "INSUFFICIENT_FUNDS" }
  }],
  "data": null
}
```

Códigos de `extensions.code`:

| Código | Cuándo |
| --- | --- |
| `INSUFFICIENT_FUNDS` | Débito mayor que el saldo disponible |
| `INVALID_AMOUNT` | Monto cero, negativo, no entero o fuera de rango |
| `ACCOUNT_NOT_FOUND` | La cuenta no existe o no es del usuario |
| `ACCOUNT_CLOSED` | Movimiento sobre una cuenta cerrada |
| `UNAUTHENTICATED` | Token ausente, inválido o vencido; credenciales incorrectas en login |
| `VALIDATION_ERROR` | Input inválido (DTO, tipos de GraphQL, rango de fechas, correo duplicado) |
| `TOO_MANY_REQUESTS` | Se superó el límite de intentos de login |
| `INTERNAL_SERVER_ERROR` | Error inesperado (se registra en el log y el cliente recibe un mensaje genérico) |

## Qué mejoraría

- Paginación por cursor para listas muy largas.
- Refresh tokens y revocación de sesiones. Hoy el JWT dura 1 h y al vencer la app vuelve al login.
- Guardar la caché de Apollo en el dispositivo para tener datos sin conexión también después de reiniciar la app.
- Mutación para cerrar cuentas y transferencias entre cuentas.
- Una pantalla con el gráfico de `balanceHistory`.
- El backend como tercer servicio de Docker Compose, y CI con lint y pruebas.
- Límite de peticiones general, no solo en el login.

## Limitaciones

- Una sola moneda por cuenta y sin conversión. Se muestra `RD$` y `US$`; otras monedas usan su código.
- La caché de la app vive en memoria: el modo sin conexión solo muestra lo cargado en la sesión actual.
- El límite de login usa `req.ip`; detrás de un proxy habría que configurar `trust proxy`.
- `balanceHistory` devuelve como máximo los 500 movimientos más recientes del rango.
- Las pruebas de integración vacían `ledger_test` y la base 1 de Redis, así que no deben apuntar a datos reales.
