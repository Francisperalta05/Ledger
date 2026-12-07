# Accounts & Ledger Service

Prueba técnica para **Qik Banco Digital**: sistema full-stack para crear cuentas bancarias, registrar créditos y débitos de forma **atómica**, consultar movimientos con filtros y paginación, y ver un resumen de balance.

- **Backend:** NestJS + GraphQL (Apollo, code-first) + TypeORM + PostgreSQL + Redis + JWT + Swagger + Winston.
- **Frontend:** Expo + React Native + TypeScript + React Navigation + Apollo Client.
- **Pruebas:** Jest + Supertest contra PostgreSQL real (backend), Jest + React Testing Library (frontend).

```text
Ledger-Fullstack/
├── docker-compose.yml       PostgreSQL 16 y Redis 7 con healthchecks y volumen
├── docker/init-test-db.sql  crea la base ledger_test para las pruebas de integración
├── backend/                 API NestJS
└── frontend/                app Expo / React Native
```

---

## Arquitectura

### Backend: monolito modular con Clean Architecture (hexagonal)

Tres módulos de negocio (`auth`, `accounts` y `ledger`), cada uno con cuatro capas. Las dependencias apuntan hacia el dominio:

```text
src/modules/<módulo>/
├── domain/          entidades, reglas y errores de dominio, puertos de repositorio (sin NestJS ni TypeORM)
├── application/     un caso de uso por operación, puertos de servicios
├── infrastructure/  entidades y repositorios TypeORM, bcrypt, JWT, Redis
└── presentation/    resolvers GraphQL (solo delegan), DTOs con class-validator, guard JWT
src/shared/          configuración validada (Joi), base de datos y migraciones, Redis y caché,
                     logger Winston, filtro de errores, escalar Cents, health check
```

| Patrón | Dónde | Para qué |
| --- | --- | --- |
| Repository (puertos y adaptadores) | `domain/*.repository.ts` → `infrastructure/typeorm-*.ts` | Los casos de uso se prueban con dobles en memoria, sin base de datos |
| Caso de uso por operación | `CreditAccountUseCase`, `DebitAccountUseCase`, `ListTransactionsUseCase`… | Cada resolver solo llama a un caso de uso |
| Unit of Work | Puerto `TransactionRunner` → `TypeOrmTransactionRunner` (`DataSource.transaction`) | El caso de uso es atómico sin conocer TypeORM |
| Ledger append-only | Tabla `transactions` con `balance_after` y un trigger que impide `UPDATE` y `DELETE` | Movimientos inmutables; el historial se reconstruye |
| Bloqueo pesimista | `SELECT … FOR UPDATE` (`pessimistic_write`) sobre la cuenta | Dos operaciones sobre la misma cuenta se ejecutan una tras otra |
| Defensa en la base | `CHECK (balance >= 0)`, `CHECK (amount > 0)`, `UNIQUE (account_id, idempotency_key)` | Aunque el código fallara, la base no acepta un saldo negativo |
| Errores de dominio | `DomainError` con un código → `GraphqlExceptionFilter` | Códigos estables en `extensions.code`, sin exponer detalles internos |

**Flujo de un crédito o débito** (`PostTransactionUseCase`):

1. Valida el monto con el value object `Money` (`INVALID_AMOUNT`).
2. Abre una transacción y lee la cuenta con bloqueo pesimista, filtrando por usuario (`ACCOUNT_NOT_FOUND`).
3. Si llega un `idempotencyKey` ya usado en esa cuenta, devuelve el movimiento original.
4. La entidad `Account` aplica la regla (`ACCOUNT_CLOSED`, `INSUFFICIENT_FUNDS`).
5. Actualiza el saldo e inserta el movimiento con `balanceAfter`. Si algo falla, hay rollback.
6. Después del commit invalida la caché de la cuenta y del resumen.

El saldo que decide un débito se lee **siempre de PostgreSQL con bloqueo**, nunca de Redis.

**Redis** cumple dos funciones:

- Caché de lectura (cache-aside) de `account(id)` y `accountSummary`, con TTL de `CACHE_TTL_SECONDS` (30 s) e invalidación en cada movimiento. Si Redis falla, la lectura sigue contra PostgreSQL.
- Contador de intentos fallidos de login por IP.

### Frontend: capas ligeras y Atomic Design

```text
src/
├── domain/      tipos (Account, Transaction, AccountSummary), dinero, fechas, validaciones y el mapeo
│                de códigos de error a mensajes (domain/errors.ts, un solo lugar)
├── data/        cliente Apollo (caché, JWT, sesión expirada), operaciones GraphQL tipadas,
│                invalidación de caché tras cada movimiento, sesión en expo-secure-store
├── hooks/       casos de uso: useLogin, useRegister, useAccounts, useAccount, useAccountSummary,
│                useCreateAccount, useCredit, useDebit, useTransactions, useNetworkStatus, useSession
├── components/  atoms · molecules · organisms con los nombres del diseño
├── screens/     LoginScreen, RegisterScreen, AccountsScreen, AccountDetailScreen,
│                NewTransactionScreen, TransactionsScreen
├── navigation/  stack de React Navigation
└── theme/       tokens extraídos del diseño (colores, tipografía, espaciado, radios, sombras)
```

| Diseño | Componentes |
| --- | --- |
| Atoms | `Button` (primary, secondary, disabled, loading, text), `Chip` (FilterChip), `TextField`, `DateField`, `SegmentedControl`, `TypeBadge`, `Spinner`, `Skeleton`, `StatusBar`, `FieldError` |
| Molecules | `NavHeader`, `AccountCard`, `TransactionRow`, `DateRangePicker`, `OfflineBanner`, `EmptyState`, `ErrorState`, `InlineAlert`, `BalanceCard` |
| Organisms | `SummaryCard`, `AccountList`, `TransactionList`, `TransactionForm`, `NewAccountSheet` |

Cada pantalla implementa los estados del diseño: normal, cargando (skeletons), vacío, error con reintento, éxito, "Saldo insuficiente", filtros sin resultados y sin conexión.

Bonus incluidos:

- Caché de Apollo con invalidación tras cada movimiento.
- Banner "Sin conexión" que muestra los datos en caché y bloquea las mutaciones.
- Transiciones de pantalla y fundido del saldo al cambiar.
- `idempotencyKey` automático: un reintento tras un corte de red no duplica el movimiento.

### Lo que se dejó fuera a propósito

Decisiones de alcance:

- **Event Sourcing y CQRS completo:** sobreingeniería para este alcance. El ledger append-only con `balanceAfter` ya permite reconstruir el historial.
- **Microservicios:** el enunciado pide un solo servicio.
- **DDD táctico completo** (agregados, domain events): basta la entidad `Account` con sus reglas y un value object `Money` simple.
- **Redux:** el estado del servidor vive en la caché de Apollo y el estado local es mínimo.

### Decisiones que no estaban en las fuentes

Elegí la opción más simple en cada caso:

| Tema | Decisión |
| --- | --- |
| Paginación | Por **offset** (`page: { limit, offset }`; `limit` 20 por defecto y 100 como máximo), con `total` y `hasNextPage`. Encaja con el "Cargar más" del diseño |
| Montos | Enteros en centavos. PostgreSQL los guarda en `bigint`; en TypeScript son `number`, validados como enteros seguros (hasta 2^53 − 1 centavos). En GraphQL se exponen con el escalar `Cents` |
| Monto no entero o no positivo | Llega hasta el dominio y responde `INVALID_AMOUNT`. Un valor que no es número responde `VALIDATION_ERROR` |
| Login fallido | `UNAUTHENTICATED` (el mismo error para correo inexistente y contraseña incorrecta) |
| Correo ya registrado | `VALIDATION_ERROR` |
| Límite de login | 5 intentos **fallidos** por IP en una ventana de 15 min (`LOGIN_MAX_ATTEMPTS`, `LOGIN_WINDOW_SECONDS`); un login correcto reinicia el contador. Código extra: `TOO_MANY_REQUESTS` |
| `idempotencyKey` reutilizado con otro tipo o monto | `VALIDATION_ERROR` (no devuelve un movimiento distinto al pedido) |
| Contraseña | Mínimo 8 caracteres, con al menos una letra y un número (el texto de ayuda del diseño) |
| Fecha del movimiento | `clock_timestamp()` al insertar, después del bloqueo: el orden por fecha coincide con el orden real de aplicación |
| Playground | Apollo Server 5 ya no incluye Playground: se usa **GraphiQL** en `/graphql` fuera de producción |
| Número de cuenta | El modelo no lo tiene: se muestran los últimos 4 caracteres del id (`•••• 4821`) |
| "Hola, Ana" | El usuario solo tiene correo: se saluda con la primera parte del correo |
| Nueva cuenta | Hoja inferior `NewAccountSheet`, como en el diseño (tipo corriente o ahorros; moneda DOP o USD) |
| Cuentas cerradas | El modelo y las reglas las soportan, pero no hay mutación para cerrar una cuenta (no está en la API pedida) |
| `balanceHistory` | Disponible en la API (máximo 500 puntos); el diseño no tiene una pantalla para mostrarlo |

---

## Requisitos

- **Node.js 24** (NestJS 12 se publica solo como ESM y Jest lo carga con `--experimental-vm-modules`) y npm 11.
- **Docker** con Docker Compose.
- Para la app: Expo Go en un dispositivo, o un simulador de iOS (Xcode) o un emulador de Android.

## Puesta en marcha

### 1. Servicios (PostgreSQL y Redis)

```bash
docker compose up -d
```

La primera vez, `docker/init-test-db.sql` crea también la base `ledger_test`. Si tu volumen ya existía de antes, créala a mano:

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

| Variable | Uso |
| --- | --- |
| `PORT` | Puerto de la API (3000) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión a PostgreSQL |
| `REDIS_HOST`, `REDIS_PORT` | Conexión a Redis |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Firma y vigencia del token (1h) |
| `CACHE_TTL_SECONDS` | TTL de la caché de lectura (30) |
| `LOGIN_MAX_ATTEMPTS`, `LOGIN_WINDOW_SECONDS` | Opcionales: límite de intentos de login |

La app no arranca si falta una variable obligatoria o si tiene un valor inválido.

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

## Pruebas y cobertura

### Backend

| Comando | Qué ejecuta |
| --- | --- |
| `npm test` | Pruebas unitarias de los casos de uso, con repositorios en memoria |
| `npm run test:cov` | Las mismas pruebas con cobertura de dominio y aplicación (`backend/coverage/`) |
| `npm run test:e2e` | Integración con Supertest contra PostgreSQL (`ledger_test`) y Redis (base 1) reales; requiere `docker compose up -d` |
| `npm run lint`, `npm run build` | ESLint con Prettier y compilación |

- **Unitarias:**
  - Crédito, débito y débito igual al saldo (queda en cero).
  - Débito de un centavo más que el saldo (`INSUFFICIENT_FUNDS`).
  - Montos inválidos (0, negativo, decimal, desborde).
  - Cuenta cerrada, cuenta ajena e idempotencia.
  - Paginación, filtros, resumen con caché, historial, register y login con límite de intentos, y regla de profundidad de consultas.
- **Integración** (`test/api.e2e-spec.ts`):
  - Registro, login, límite por IP y JWT obligatorio.
  - Cuentas, créditos y débitos con todos los códigos de error.
  - Filtros por tipo y fecha, paginación, resumen e invalidación de caché.
  - Historial, idempotencia, aislamiento entre usuarios y `/health`.
- **Concurrencia** (`test/ledger-concurrency.e2e-spec.ts`):
  - 20 débitos simultáneos sobre un saldo que alcanza para 10: exactamente 10 se aceptan, el saldo queda en 0 y créditos − débitos = saldo.
  - 40 operaciones mezcladas en paralelo: la cadena de `balanceAfter` cuadra movimiento a movimiento.
  - La misma `idempotencyKey` enviada en paralelo registra un solo movimiento.
- **Atomicidad** (`test/ledger-atomicity.e2e-spec.ts`):
  - Si falla el guardado del movimiento (después de actualizar el saldo), el saldo no cambia (rollback real en PostgreSQL).
  - La base rechaza un saldo negativo (CHECK) y la edición o el borrado de movimientos.

### Frontend

| Comando | Qué ejecuta |
| --- | --- |
| `npm test` | Jest + React Testing Library con la API simulada (`MockLink` sobre la caché real de la app) |
| `npm run test:cov` | Con cobertura (`frontend/coverage/`) |
| `npm run lint`, `npm run typecheck` | ESLint (config de Expo y Prettier) y TypeScript estricto |

Cubren:

- El dominio: dinero, fechas, validaciones y mapeo de errores.
- La capa de datos: paginación en caché, invalidación tras un movimiento, encabezado JWT y sesión expirada.
- Los hooks.
- Los componentes.
- Las seis pantallas en sus estados de carga, error con reintento, vacío, éxito, saldo insuficiente, filtros sin resultados y sin conexión.

### Resultados de la última ejecución

| Suite | Resultado |
| --- | --- |
| Backend unitarias | 38 de 38 ✔ · cobertura de casos de uso: 100 % de líneas (99.6 % de sentencias en dominio y aplicación) |
| Backend integración, concurrencia y atomicidad | 24 de 24 ✔ |
| Frontend | 88 de 88 ✔ · cobertura total: 92 % de líneas |
| Lint y build | backend y frontend sin errores; el bundle de iOS se genera con `expo export` |

## Ejemplos GraphQL

Todas las operaciones, salvo `register` y `login`, requieren `Authorization: Bearer <accessToken>`. Los montos van en **centavos**: `1250000` = RD$ 12,500.00.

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

| `extensions.code` | Cuándo |
| --- | --- |
| `INSUFFICIENT_FUNDS` | Débito mayor que el saldo disponible |
| `INVALID_AMOUNT` | Monto cero, negativo, no entero o fuera de rango |
| `ACCOUNT_NOT_FOUND` | La cuenta no existe o no pertenece al usuario |
| `ACCOUNT_CLOSED` | Movimiento sobre una cuenta cerrada |
| `UNAUTHENTICATED` | Token ausente, inválido o vencido; credenciales incorrectas en login |
| `VALIDATION_ERROR` | Input inválido (DTO, sintaxis o tipos de GraphQL, rango de fechas, correo duplicado) |
| `TOO_MANY_REQUESTS` | Límite de intentos de login superado |
| `INTERNAL_SERVER_ERROR` | Error inesperado (se registra en el log; el cliente recibe un mensaje genérico) |

## Mejoras propuestas

- Paginación por cursor (keyset sobre `created_at, id`) para listas muy largas, que hoy usan offset.
- Refresh tokens y revocación de sesiones; hoy el JWT dura 1 h y al vencer la app vuelve al login.
- Persistir la caché de Apollo en el dispositivo para tener datos sin conexión también tras reiniciar la app.
- Mutación para cerrar cuentas, y transferencias entre cuentas como dos movimientos en una sola transacción.
- Pantalla con el gráfico de `balanceHistory`.
- Backend como tercer servicio de Docker Compose, y CI con lint, pruebas y cobertura.
- Límite de peticiones general (no solo en el login) y métricas o trazas (OpenTelemetry).

## Limitaciones conocidas

- Moneda única por cuenta y sin conversión entre monedas. El formato muestra `RD$` (DOP) y `US$` (USD); otras monedas usan su código.
- La caché de la app vive en memoria: el modo sin conexión muestra lo cargado durante la sesión actual.
- El límite de login usa la IP de la petición (`req.ip`); detrás de un proxy habría que configurar `trust proxy`.
- `balanceHistory` devuelve como máximo los 500 movimientos más recientes del rango.
- Las pruebas de integración vacían `ledger_test` y la base 1 de Redis; no deben apuntar a datos reales.
