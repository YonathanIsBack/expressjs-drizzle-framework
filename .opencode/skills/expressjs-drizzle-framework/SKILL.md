---
name: ExpressJS + Drizzle Framework
description: Use when adding, changing or reviewing any module in this Express + drizzle-orm MySQL backend. Explains the BaseService/BaseController contract, rowversion concurrency, audit trail, pagination, routing and error rules that every resource must follow.
---

# ExpressJS + Drizzle Framework

This repository is a base framework, not a single application. The base layer (`BaseService`, `BaseController`, exception middleware, audit trail, pagination, auth) is the product. `Category` and `Sales` are the two worked examples:

- `Category` — the starter CRUD module. Copy its shape for any new simple resource.
- `Sales` — the advanced module. Copy its shape only when you need status flow, operations, transactions and cross-entity audit sources.

Never invent a new pattern when one of these two already covers the case.

## 1. Decide which layer owns the change

| Concern | Owner |
|---|---|
| Reading and validating the request body, query and params | Controller |
| Shaping the response body | Controller |
| Opening `db.transaction(...)` | Controller |
| Business rules, status checks, cross-entity side effects | Service |
| Database reads and writes | Service |
| Row shape, derived fields, FK references | Model |
| Human readable audit labels | Service (`getReadableColumnName`) |

A controller does not query the database except for the transaction boundary it wraps. A service never touches `req` or `res`. A service never opens a transaction.

### Service depth rule — read this before injecting one service into another

A domain service may call another domain service at most one level deep, and only `SalesService`
is allowed to. Every service it injects is a leaf:

```
SalesService -> SalesItemService, ItemService, PaymentChannelService, SalesPaymentService, CustomerService
```

All other services are leaves with no domain service dependency. `ItemService` calls
`CategoryService` or a price service? No. If a feature needs a second hop, the hop goes in the
controller, which may call as many services as it wants. `SalesItemController.getSalesItems` is the
reference: it gets lines from `SalesItemService` and each line's item from `ItemService`, and
neither service knows about the other.

`BaseService` calling `AuditTrailService` is the only exception; it is framework infrastructure.


## 2. Adding a resource: the Category path

Five files, in this order. Read `src/services/CategoryService.ts`, `src/controllers/CategoryController.ts`, `src/models/Category.ts` and `src/routes/category.routes.ts` before writing anything.

### 2.1 Model — `src/models/<Entity>.ts`

```ts
import { sql } from 'drizzle-orm';
import { int, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core';

export const <Entity> = mysqlTable('<entity>_tbl', {
  id: int('id').primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});
```

Rules:
- PascalCase keys, snake_case column names, `*_tbl` table names.
- Always define `id`, `createdAt`, `updatedAt`, `rowversion`. Add `status` only when the entity has a lifecycle.
- `findAllPaginated` orders by `createdAt`; a model without it breaks every list endpoint.
- Derived fields are built in the model, not the service. See `buildCustomer` in `models/Customer.ts`: it returns `CustomerEntity = CustomerRecord & { fullName: string }`.
- Register the table name in `src/constant/ModelNames.ts` when it can appear in a foreign-key error message.

### 2.2 Service — `src/services/<Entity>Service.ts`

```ts
export class <Entity>Service extends BaseService {
  constructor() {
    super(<Entity>);
  }

  async getAll(options: PaginationOptions = {}) {
    return await this.findAllPaginated<any>(options);
  }

  protected override buildSearchWhereClause(searchParam?: string): SQL | undefined {
    if (!searchParam || searchParam.trim() === '') {
      return undefined;
    }
    const searchTerm = `%${searchParam}%`;
    return sql`${<Entity>.name} LIKE ${searchTerm}`;
  }

  async create(data: { name: string }, transaction?: any) {
    return await this.save(data, transaction);
  }

  async update(id: number, data: { name?: string }, rowversion: number, transaction?: any) {
    return await super.update(id, data, rowversion, 'update', transaction);
  }

  protected override getReadableColumnName(columnName: string): string {
    const columnMapping: Record<string, string> = { name: 'Name' };
    return columnMapping[columnName] || columnName;
  }
}
```

Rules:
- Always `extends BaseService` and call `super(<Model>)`.
- Always accept `transaction?: any` as the last parameter of every write method, even before a caller needs it, and forward it to `save`/`update`/`getOneById` and any nested service call.
- Always go through `save`/`update`. A raw `db.update(...)` on a domain table skips the rowversion check and silently overwrites concurrent edits.
- Override `buildSearchWhereClause(searchParam, options)` for search. It receives the whole options object so a child resource can filter by parent id. See `SalesPaymentService`.
- Override `getReadableColumnName` so audit explanations read `Customer Name` instead of `customerName`.
- If the list must enrich rows, map `data` and return `{ data: enriched, pagination }`, but never by calling another domain service. Enrichment that needs a second service belongs in the controller. See `SalesItemController.getSalesItems`.
- Entity display names for exceptions are the caller's job, not the service's.

### 2.3 Controller — `src/controllers/<Entity>Controller.ts`

```ts
export class <Entity>Controller extends BaseController {
  constructor(private <entity>Service: <Entity>Service) {
    super(<entity>Service, '<Entity>');
  }

  async getAll<Entity>s(req: Request, res: Response) {
    const { data, pagination } = await this.<entity>Service.getAll(this.extractPagination(req));
    const response = okWithBody({ <entity>s: data, pagination });
    res.json(response);
  }
}
```

Rules:
- `extends BaseController` and call `super(<service>, '<Entity Display Name>')`. That display name appears verbatim in `EntityNotFoundException('<Entity>')` messages.
- Verify the body in the controller with `validateRequiredField` or an explicit check, then throw `FieldRequiredException`.
- Check for duplicates with `EntityAlreadyExistException('<Entity>', name)`, excluding the current record on update.
- Check the record exists with `EntityNotFoundException('<Entity>')` before any update or delete.
- Use `okWithBody` and `createdWithBody`. `res.json(...)`, not `res.status(...)`, because the body already carries `code`.
- Do not add `try/catch`. The global handler maps exceptions to responses.
- `src/responseBuilder.ts` is the only response builder.

### 2.4 Router — `src/routes/<entity>.routes.ts`

```ts
const router = Router();

router.get('/', (req, res) => <entity>Controller.getAll<Entity>s(req, res));
router.get('/:<entity>Id', (req, res) => <entity>Controller.getOne<Entity>(req, res));
router.post('/', (req, res) => <entity>Controller.create<Entity>(req, res));
router.put('/:<entity>Id', (req, res) => <entity>Controller.update<Entity>(req, res));
router.delete('/:<entity>Id', (req, res) => <entity>Controller.delete<Entity>(req, res));
router.get('/:<entity>Id/audit-trail', (req, res) => <entity>Controller.getAuditTrails(req, res));

export default router;
```

Register it in `src/routes/index.routes.ts` inside `routes(app)`:

```ts
app.use('/<entity>', <entity>Routes);
```

The `audit-trail` route is free once the controller extends `BaseController`. Do not reimplement it.

### 2.5 Wiring

Services are instantiated by hand in the router file, dependencies passed through the constructor. `new <Entity>Service()` then `new <Entity>Controller(service)`. There is no container. Follow `routes/sales.routes.ts` when a service needs several collaborators.

## 3. Child resources

A child never gets a top-level router. It is mounted on the parent:

```
/sales/:salesId/item
/sales/:salesId/sales-payment
/items/:itemId/image
```

Rules:
- The child controller does not extend `BaseController`. `extractRecordId` would pick the wrong param when both `salesId` and `salesItemId` are present.
- The child controller validates the parent exists first, then the child.
- The child service guards on parent status when the parent has a lifecycle. `SalesItemService.create` and `updateChild` reject when `sales.status !== CREATED`.
- Name write methods for children distinctly, e.g. `updateChild`, so they do not shadow the base `update` contract.

## 4. Status flow and operations (the Sales path)

Read `src/services/SalesService.ts` in full before copying this pattern.

Flow: `CREATED` -> `CONFIRMED` -> `WAITING FOR PAYMENT` -> `PAID` -> `ON DELIVERY` -> `DELIVERED` -> `CLOSED`, plus `CANCELLED`.

Structure:
1. Declare operation names and display names in a `Record<string, Operation>` at module scope.
2. `buildOperations(record)` returns the operations legal for the current status.
3. `operation(record, rowversion, operationName, additionalInformation)` calls `compareRowVersion` first, then dispatches to one method per operation.
4. Each operation method re-checks the status it expects and throws `RecordValidationException('Cannot <verb>, status has changed')` when it does not match.
5. The status write itself uses `super.update(id, { status }, record.rowversion, '<actionName>')`.

Critical rule: a service's public `update` may guard on status. Status-changing operations therefore call `super.update(...)` directly, which skips that guard. Do not route an operation through the guarded `update`.

Expose operations over HTTP with `GET /:id/operation` (what is allowed now) and `POST /:id/operation` (perform one). See `SalesController.getOperations` and `SalesController.operation`.

## 5. Transactions

The controller owns the transaction boundary:

```ts
const created = await db.transaction(async (tx) =>
  this.salesService.create({ ... }, tx)
);
```

The service receives `tx` and forwards it to every `save`/`update`/`getOneById` and every nested service method. A conflict on any row throws and rolls back the whole transaction.

Only open a transaction when more than one row changes atomically. Single-row creates go through `save` with no handle.

## 6. Audit trail

Audit entries are written automatically by `BaseService.save` and `BaseService.update`. Never write one by hand and never call `AuditTrailService.create` from a domain service.

Two kinds of provenance:
- Request origin: filled by `jwtMiddleware` from `req.originalUrl` and the `X-Menu-Url` header.
- Originating record: wrap cross-entity writes in `withAuditSource(this.buildAuditSource(recordId), async () => { ... })`. This records which record caused the change.

Wrap only the writes that mutate another entity's rows. The caller's own status write stays outside the scope so it carries no source. `SalesService.confirm`, `delivered` and `pay` demonstrate this.

Explanations are built by `buildAuditTrailExplanation`. `save` yields an empty explanation; anything else yields `Username <username> do <action>` plus a comma-separated diff. Improve them only through `getReadableColumnName`.

## 7. Concurrency

`rowversion` is the guard. It starts at 1 on insert, is incremented on every `update`, and is compared before every write. A mismatch throws `BaseException(409, ...)`.

Clients send `rowversion` back in the body. Never accept a write without it. Never bypass the comparison.

## 8. Pagination

Every list endpoint is paginated, no exceptions.

- `PaginationOptions = { page?, limit?, searchParam? }`, defaults `page = 1`, `limit = 10`.
- Use `this.extractPagination(req)` in the controller, which also sanitizes `searchParam`.
- Use `findAllPaginated` in the service. Do not hand-roll `limit`/`offset`.
- Return `{ data, pagination: { page, limit, total, totalPages } }` and wrap it in the response key named after the resource.

## 9. Errors and responses

Throw, never catch. Available exceptions:

| Exception | Status |
|---|---|
| `BaseException(statusCode, message)` | as given |
| `EntityNotFoundException(entityName)` | 404 |
| `EntityAlreadyExistException(entity, entityName)` | 400 |
| `FieldRequiredException(fieldName)` | 400 |
| `RecordValidationException(message)` | 400 |
| `RecordIsUsedException(childTableName)` | 400 |
| `FailedLoginException` | 401 |
| `SessionTokenNotValidException` | 401 |
| `FileUploadTypeException(types)` | 400 |

Note the filename is `FileUploadTypeExcetion.ts` (typo preserved). Import the default export.

Responses come from `src/responseBuilder.ts`: `okWithBody`, `createdWithBody`, `badRequest`, `internalServerError`, `withStatusCode`. Each returns `{ code, message, ...body }`.

`errorMiddleware` maps an exception with a `statusCode` to `<status>` plus `{ code, message, message }`, and one without to `500`. Everything is logged through `utils/logger.ts`.

## 10. Auth

`jwtMiddleware` runs before every private router. It skips only `POST /login`, `POST /user` and `POST /user/authenticate`. On success it stores `{ userId, username, url, menuUrl }` in `requestContext` (AsyncLocalStorage) for the rest of the request.

Do not read the user from `req.user` inside services. Read `requestContext.getStore()`.

The public router at `/v1` is mounted before `routes(app)` and is unauthenticated by design.

## 11. Coding rules

- TypeScript strict, explicit return types on exported functions.
- No comments in code.
- Classes only for controllers and services. Everything else is functional.
- No abbreviations in names.
- Use `x == null` to test null and undefined together.
- Name functions, parameters and variables by what they mean in the domain.
- Configuration comes from `.env` through `dotenv`, read where used.
- Do not refactor `BaseException.ts`, `exception.middleware.ts` or `responseBuilder.ts`.
- Do not add a second response builder.
- Do not add a dependency when the standard library or an installed package already covers it.

## 12. Before you finish

1. `node node_modules/typescript/bin/tsc --noEmit` passes.
2. The new router is registered in `src/routes/index.routes.ts`, or the child route is added to the parent router.
3. Every service write method takes `transaction?: any` last, and the new service injects no domain service unless it is `SalesService`.
4. The model has `createdAt` and `rowversion`.
5. `getReadableColumnName` covers every column a user will see in the audit trail.
6. Duplicate checks exist on create and, excluding self, on update.
7. `audit-trail` is routed when the controller extends `BaseController`.
