# Project Context & Guidelines

## Overview
`ExpressJS + Drizzle Framework` (`expressjs-drizzle-framework`) is a reusable backend base framework (TypeScript + Express 5 + drizzle-orm/MySQL). The base layer (`BaseService`, `BaseController`, exceptions, audit trail, pagination, JWT auth) is the product; new projects clone it and start writing domain code immediately. `Category` is the starter CRUD example and `Sales` is the advanced example (status flow, operations, transactions, nested children, audit sources).

Two documents accompany this file:
- `docs/ARCHITECTURE.md` - human guide to the project structure.
- `.opencode/skills/expressjs-drizzle-framework/SKILL.md` - agent guide with copy-ready templates for every rule below.

## Stack
- Runtime: Node.js, TypeScript (strict)
- Framework: Express 5
- ORM: drizzle-orm (mysql2)
- Auth: JWT (`jsonwebtoken`), password hashing with `bcrypt`
- Uploads: `multer` (memory storage) + `sharp` (compression)
- Logging: `pino` + `pino-roll` (daily rotation to `./logs`)
- Process manager: `pm2` (`ecosystem.config.js`)

## Directory Structure
- `src/configurations`: Application configuration (`DatabaseConnection.ts` for the db pool, `CorsConfiguration.ts`)
- `src/constant`: Constant values and enums (`Constant.ts`, `ModelNames.ts`, `action/`, `status/`)
- `src/controllers`: Handle request/response. All main controllers extend `BaseController`
- `src/controllers/open-api`: Controllers for the public API
- `src/exception`: Exceptions, all extending `BaseException`
- `src/middleware`: `jwt.middleware.ts` and `exception.middleware.ts`
- `src/models`: drizzle table definitions
- `src/routes`: Routers, aggregated by `routes/index.routes.ts`
- `src/routes/open-api/v1`: Public versioned API router
- `src/services`: Business logic, business flow and database handling. All main services extend `BaseService`
- `src/types`: Shared types (`BaseRecord.ts`)
- `src/utils`: Utilities (`validations.ts`, `RequestContext.ts`, `logger.ts`)

## Entry Point
`src/index.ts` wires, in order: CORS, JSON body parser, static `/uploads`, public router at `/v1`, then `routes(app)` which applies `jwtMiddleware`, all private routers, a 404 fallback and `errorMiddleware`.

## Routing
Private routers are mounted inside `routes(app)` after `jwtMiddleware`, so they are authenticated by default:

| Prefix | Router |
| --- | --- |
| `/login` | `login.routes.ts` |
| `/user` | `user.routes.ts` |
| `/items` | `item.routes.ts` |
| `/category` | `category.routes.ts` |
| `/city` | `city.routes.ts` |
| `/district` | `district.routes.ts` |
| `/sub-district` | `subDistrict.routes.ts` |
| `/customer` | `customer.routes.ts` |
| `/payment-channel` | `paymentChannel.routes.ts` |
| `/sales` | `sales.routes.ts` |

Nested resources are owned by their parent router. Sales children live under `/sales/:salesId/...` (`item`, `sales-payment`, `operation`, `audit-trail`). Item children live under `/items/:itemId/...` (`image`, `audit-trail`). City children live under `/city/:cityId/district` and `/city/:cityId/district/:districtId/sub-district`. Do not create a standalone top-level router for a child resource.

The public router is mounted at `/v1` before `routes(app)` and is therefore not authenticated: `/v1/items`, `/v1/items/:itemId`.

`jwtMiddleware` skips only `POST /login`, `POST /user` and `POST /user/authenticate`. Everything else requires a `Bearer` token. On success it stores `{ userId, username }` in `AsyncLocalStorage` (`requestContext`) for the lifetime of the request.

## Architecture

### BaseService (`src/services/BaseService.ts`)
Every domain service extends `BaseService` and calls `super(<Model>)` in its constructor.

Provided:
- `save<T>(data, transaction?)`: inserts with `rowversion: 1`, then writes an audit trail entry with action `save`
- `update<T>(id, data, incomingRowVersion, action = 'update', transaction?)`: checks existence, compares `rowversion`, increments `rowversion`, refreshes `updatedAt`, writes an audit trail entry with the given `action`
- `getOneById(id, transaction?)` and `getOne(filter)`
- `delete(id)`: translates MySQL `ER_ROW_IS_REFERENCED_2` into `RecordIsUsedException`
- `getOperations(id)` and `buildOperations(record)`
- `findAllPaginated<T>(options)`: the shared list implementation
- `buildAuditTrailExplanation(auditTrail)` plus `buildUserActionExplanation`/`buildDifferencesExplanation`

`transaction` is an optional drizzle transaction handle. When omitted the write uses `db`; when supplied (inside `db.transaction(...)`) every read, write and audit entry runs on that handle. `AuditTrailService.create` accepts the same optional handle.

Overrides available to subclasses:
- `buildSearchWhereClause(searchParam, options)`: return the `SQL` where clause, or `undefined` for no filter. Receives the whole options object so services can add filters such as `salesId`.
- `getReadableColumnName(columnName)`: map a column name to a human readable name for audit explanations. Base returns the column name unchanged.
- `buildOperations(record)`: declare the operations available for a status.

`compareRowVersion(current, incoming)` is a standalone export used before operations.

### Concurrency
`rowversion` is the concurrency guard, and it is the reason `save`/`update` exist on `BaseService`. Never bypass them with raw `db.update(...)` / `tx.update(...)` statements on domain tables: raw queries skip the rowversion comparison and silently overwrite concurrent changes.

When a flow must change several rows atomically (for example sales `create` generating a transaction code, or sales `confirm` updating every line's item), the **controller** opens `db.transaction(async (tx) => ...)` and passes `tx` into the service. The service must not open its own transaction; it accepts an optional trailing `transaction` parameter and forwards it to `save`/`update`/`getOneById` and to any nested service call. Each row is then rowversion-checked and any conflict rolls the whole transaction back.

Convention: **every** service `create` and `update` takes `transaction?: any` as its last parameter and forwards it to `save`/`update`/`getOneById`. All services comply. The same applies to any other write method a service exposes (`createMany`, `delete`, `updateThumbnail`, `updateChild`) — take the handle and pass it on. A service never opens its own transaction.

A service whose public `update` guards on status should accept `action` and only apply the guard when `action === 'update'`, so operations can pass their own action name.

### Pagination
All list endpoints are always paginated. Services delegate to `findAllPaginated` rather than querying directly, so pagination and ordering stay in one place.

`PaginationOptions` = `{ page?, limit?, searchParam? }`. Defaults: `page = 1`, `limit = 10`. Results are ordered by `createdAt` descending. There is currently no maximum on `limit`.

`findAllPaginated` returns `PaginatedResult<T>` = `{ data: T[], pagination: { page, limit, total, totalPages } }`.

Services that only list rows return the paginated result unchanged. A service that must enrich rows maps `data` and returns `{ data: enriched, pagination }`, but never by calling another domain service: enrichment that needs a second service belongs in the controller (see `SalesItemController.getSalesItems`).

Types `Operation`, `PaginationOptions`, `Pagination`, `PaginatedResult` are exported from `BaseService`.

### Audit Trail
`AuditTrailService` (singleton `auditTrailService`) is append-only. `BaseService.save` and `BaseService.update` call it automatically; services must not write audit entries manually. The acting user is read from `requestContext`.

`audit_trail_tbl` stores `model`, `service_name`, `package_name`, `record_id`, `action`, `old_record`, `new_record` (JSON text), `user_id`, `username`, plus the source columns below.

### Audit Trail Source
Audit entries record *what caused* a change, which matters when a transaction mutates master data (sales changing `item_tbl`).

Two layers:
- **Request origin** — `jwtMiddleware` stores `url` (`req.originalUrl`) and `menuUrl` (from the `X-Menu-Url` request header) in `requestContext`. These populate `source_url` and `source_menu_url` on every entry automatically.
- **Originating record** — `withAuditSource(source, callback)` from `utils/RequestContext` runs the callback with `{ id, serviceName, packageName }` attached to the context. These populate `source_id`, `source_service_name`, `source_package_name`. `AsyncLocalStorage.run` gives a fresh store, so the scope unwinds automatically and survives `db.transaction`.

`BaseService.buildAuditSource(recordId)` builds that object from the calling service. Only wrap the writes that mutate *another* entity's rows; the caller's own header write stays outside the scope so it carries no source. `SalesService.confirm`/`delivered`/`pay` use this.

### Customer Master Data
`customer_tbl` holds reusable customer records: `firstName` (required), `middleName`, `lastName`, `phoneNumber`, `email`, `fullTextAddress`, `subDistrict`, `district`, `city`, `postCode`.

`fullName` is not a column. It is a transient field built by `buildCustomer(row)` in `models/Customer.ts` (`CustomerEntity` = `CustomerRecord & { fullName: string }`), applied by `CustomerService` on every return. Keep name composition in the model, not in consuming services.

`sales_tbl` has a nullable `customer_id` FK plus the denormalized `customer_name` / `address` snapshot. On sales create: no `customerId` -> a new customer row is created from `customerName` + `address`; `customerId` present -> the snapshot is filled from master data. Sales update re-syncs the snapshot from master data when `customerId` is supplied, which is safe because editing is only allowed while `CREATED`.

`BaseController.getAuditTrails` serves `GET /<resource>/:id/audit-trail`. It validates the record exists, fetches the last 10 entries for that model and record, and appends an `explanation` to each entry.

Explanation rules: action `save` produces an empty explanation. Otherwise it reads `Username <username> do <action>` followed by a comma-separated diff of `old_record` vs `new_record`, with `id`, `rowversion`, `createdAt` and `updatedAt` excluded, each difference rendered as `<Readable Column> changed from <old> to <new>`.

### BaseController (`src/controllers/BaseController.ts`)
Main controllers extend `BaseController` and call `super(<service>, '<Entity Display Name>')` in the constructor. It provides:
- `getAuditTrails(req, res)`
- `extractRecordId(req)`: finds the param ending in `Id`
- `extractPagination(req)`: reads and sanitizes `searchParam` and parses `page`/`limit`
- `sanitizeSearchParam(param)`

Controllers that do not extend it: `ItemImageController` and `SalesItemController`.

## Coding Patterns
- Use **TypeScript** with explicit return types.
- Use the Controller to verify, sanitize and check the payload body.
- Use the Controller to shape and return the response body.
- Use Services for business logic, business flow and database handling.
- Always use `responseBuilder` for the response body.
- The project already has a global exception handler. Do not add `try/catch` by default; throw the domain exceptions instead.
- For models always use PascalCase keys in the drizzle definition, with snake_case column names.
- Every table follows the convention `id`, `createdAt`, `updatedAt`, `rowversion`, plus a `status` column where the entity has a lifecycle.
- `rowversion` is used for optimistic concurrency. Clients send it back on update.
- `findAllPaginated` sorts by `createdAt`, so new models must define `createdAt`.

## Responses & Errors
`src/responseBuilder.ts` is the response builder used by controllers: `okWithBody`, `createdWithBody`, `badRequest`, `internalServerError`, `withStatusCode`. Each returns `{ code, message, ...body }`.

`src/responseBuilder.ts` is the only response builder. There is no second one.

`exception.middleware.ts` reads `statusCode` from `BaseException`. If `statusCode` is missing it responds `500`; otherwise it responds with that status and `{ code, message, message }`. Errors are logged through `utils/logger.ts`.

Available exceptions in `src/exception`:
- `BaseException(statusCode, message)` — base class
- `EntityNotFoundException(entityName)` — 404
- `EntityAlreadyExistException(entity, entityName)` — 400
- `FieldRequiredException(fieldName)` — 400
- `RecordValidationException(message)` — 400
- `RecordIsUsedException(childTableName)` — 400
- `FailedLoginException` — 401
- `SessionTokenNotValidException` — 401
- `FileUploadTypeException(types)` — 400 (note the filename is `FileUploadTypeExcetion.ts`)

## Validation Utilities
`src/utils/validations.ts`:
- `validateRequiredField(fieldName, value)` — accepts `string | number`; numbers pass unless `null`/`undefined`; strings must be non-empty after trim
- `validateItemExists(service, itemId)`
- `validateDateRange(validFrom, validTo)`
- `parseDateString(dateString, format = 'iso')` — supports `invalid` ISO and `dd-mm-yyyy`

## Domain Rules
Sales status flow: `CREATED`, `CONFIRMED`, `WAITING FOR PAYMENT`, `PAID`, `ON DELIVERY`, `DELIVERED`, `CLOSED`, `CANCELLED`.

Sales operations: `confirm`, `waitForPayment`, `pay`, `deliver`, `delivered`, `close`, `cancel`.

Important: a service's public `update` may guard on status (for example sales updates only while `CREATED`). Status-changing operations therefore call `super.update(...)` directly to bypass that guard, or call the service `update` with a non-`update` action name so the guard is skipped. Follow this pattern for new operations.

Side effects:
- Sales `confirm`: `quantityOnHold += qty`, `quantitySellable -= qty` per item
- Sales `delivered`: `quantityOnHold -= qty`, `quantityOnHand -= qty` per item
- Sales `pay`: resolves the payment channel, creates a `sales_payment_tbl` row, then sets `PAID` and `paymentDate`
- Sales `deliver`: sets `ON_DELIVERY` and `deliveryDate`
- Sales creation generates `transactionCode` as `TAKEONE-<yyyymmdd>-<nnn>` where `nnn` resets daily per order date. The sequence is read with `SELECT ... FOR UPDATE` inside the create transaction, so concurrent creates on the same date serialize. An index on `order_date` is needed for the empty-set gap lock to hold.

Each `operation()` method takes `additionalInformation`, validates the current status, and dispatches to a per-operation method.

### Sales Status Guards
`SalesService.update` rejects any edit unless status is `CREATED`, so every status-changing operation calls `super.update(...)` directly with its action name (`confirm`, `pay`, `deliver`, `delivered`, `close`, `cancel`).

Line CRUD is likewise only allowed while the sales header is `CREATED`; `SalesItemService.create` and `updateChild` enforce this and throw `RecordValidationException` otherwise.

## File Uploads
`ItemImageController.uploadImages` accepts `multipart/form-data` field `images` (max 10). Allowed mime types: `image/jpeg`, `image/jpg`, `image/png`, otherwise `FileUploadTypeException`. Images are compressed with `sharp` (resized to fit 800x800, JPEG quality 80) into `uploads/items/<itemId>/` and the relative `path` is persisted. `uploads` is served statically and is git-ignored. `isThumbnail` is a `tinyint`; setting it to `1` clears the flag on all other images of the item first.

## Rules (DOs and DON'Ts)
- **DO** write clean code.
- **DO** avoid abbreviation; name functions, parameters and variables concisely and meaningfully.
- **DO** use classes only for controllers and services; use functional programming for anything else.
- **DO** extend `BaseService` and `BaseController` for new domain resources.
- **DO** route child resources through their parent router.
- **DO** throw the existing exceptions instead of inventing new ones.
- **DO** pass the drizzle `transaction` handle down to `save`/`update` when writing inside `db.transaction(...)`.
- **DO** accept `transaction?: any` as the last parameter of every service write method, even before a caller needs it.
- **DO** keep domain services leaf-thin: a service injects another domain service only if it is `SalesService`. Any second hop belongs in the controller.
- **DO** use `x == null` to check both `null` and `undefined`; the project does not enable a lint rule against it.
- **DON'T** write any kind of comments.
- **DON'T** open a `db.transaction` inside a service; the controller owns the transaction boundary.
- **DON'T** bypass `save`/`update` with raw `db.update(...)`/`tx.update(...)` on domain tables; that skips the `rowversion` check.
- **DON'T** duplicate model-derived fields in services; build them in the model (for example `buildCustomer` producing `fullName`).
- **DON'T** refactor or change `BaseException.ts`, `exception.middleware.ts`, `responseBuilder.ts`.
- **DON'T** add a second response builder; `src/responseBuilder.ts` is the only one.

## Commands
- Build: `npm run build`
- Dev: `npm run start-dev`
- Type check: `npx tsc --noEmit`
- Production: `npm run build` then `pm2 start ecosystem.config.js`
- PM2 helpers: `pm2:start`, `pm2:stop`, `pm2:restart`, `pm2:delete`, `pm2:logs`, `pm2:monit`
