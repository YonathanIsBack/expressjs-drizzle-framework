# ExpressJS + Drizzle Framework — Architecture Guide

This repository is a reusable Express + drizzle-orm (MySQL) backend skeleton. The base layer is the
product: it gives every new project a working controller/service/model/router split, optimistic
concurrency, an automatic audit trail, pagination, JWT auth, logging and error handling on day one.

Clone it, rename it, delete the example modules you do not need, and start writing domain code
immediately.

- `Category` is the starter example. It is the smallest complete resource: list, read, create,
  update, delete, audit trail.
- `Sales` is the advanced example. It adds status flow, operations, transactions, nested child
  resources and cross-entity audit provenance.

Everything else (items, customers, cities, districts, payment channels, users) stays because the
`Sales` example depends on it and because those modules double as reference material.

---

## 1. Quick start

```
cp .env.example .env          # fill DATABASE_* and JWT_SECRET
npm install
npm run start-dev             # nodemon over src/index.ts
node node_modules/typescript/bin/tsc --noEmit   # type check
npm run build && npm start    # production
```

`.env` keys: `DATABASE_HOST`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_NAME`,
`CORS_ALLOWED_HOSTS`, `LOG_LEVEL`, `JWT_SECRET`, `PORT`.

---

## 2. Request lifecycle

```
HTTP request
  |
  |-- CORS middleware                 configurations/CorsConfiguration.ts
  |-- express.json()                  body parser
  |-- /uploads static                 uploads/ directory
  |-- /v1 public router               routes/open-api/v1/index.ts   (no auth)
  |
  |-- jwtMiddleware                   middleware/jwt.middleware.ts
  |     verifies Bearer token
  |     stores { userId, username, url, menuUrl } in AsyncLocalStorage
  |
  |-- domain router                   routes/<resource>.routes.ts
  |     instantiates service(s) and controller(s)
  |
  |-- controller                      controllers/<Resource>Controller.ts
  |     validates body, params, query
  |     opens db.transaction when several rows change
  |
  |-- service                         services/<Resource>Service.ts
  |     business rules, status checks, cross-entity side effects
  |     all writes go through BaseService.save / BaseService.update
  |
  |-- model                           models/<Entity>.ts
  |     drizzle table definition
  |
  |-- 404 fallback
  |-- errorMiddleware                 middleware/exception.middleware.ts
        maps BaseException.statusCode to the HTTP response
        anything else becomes 500
```

The order matters. Anything mounted before `routes(app)` is unauthenticated. Anything mounted
inside `routes(app)` is authenticated.

---

## 3. Directory map

```
src/
  index.ts                          entry point, middleware order
  responseBuilder.ts                response envelopes (the real one)

  configurations/
    DatabaseConnection.ts           drizzle instance over a mysql2 pool
    CorsConfiguration.ts            origin allow-list from CORS_ALLOWED_HOSTS

  constant/
    Constant.ts                     shared literals
    ModelNames.ts                   table name -> display name for FK errors
    action/Sales.ts                 operation names
    status/Sales.ts                 status names

  controllers/
    BaseController.ts               audit trail, param extraction, pagination
    <Resource>Controller.ts         request validation + response shaping
    open-api/OpenApiController.ts   unauthenticated read-only API

  exception/
    BaseException.ts                base class carrying statusCode
    *Exception.ts                   one class per failure mode

  middleware/
    jwt.middleware.ts               token verification + request context
    exception.middleware.ts         global error -> JSON response

  models/
    <Entity>.ts                     drizzle table + derived-field builders

  routes/
    index.routes.ts                 private router aggregation
    <resource>.routes.ts            per-resource router + dependency wiring
    open-api/v1/index.ts            public router

  services/
    BaseService.ts                  CRUD, rowversion, audit, pagination
    AuditTrailService.ts            append-only audit writer/reader
    <Resource>Service.ts            business logic

  types/BaseRecord.ts               minimal shared record shape
  utils/
    RequestContext.ts               AsyncLocalStorage request + audit source
    validations.ts                  field/date validation helpers
    logger.ts                       pino rotating error logger
    responseBuilder.ts              STALE - do not use
```

---

## 4. The base layer

### 4.1 BaseService

Every domain service extends it and calls `super(<Model>)`.

| Method | Behaviour |
|---|---|
| `save(data, transaction?)` | Inserts with `rowversion: 1`, then writes an audit entry with action `save` |
| `update(id, data, incomingRowVersion, action?, transaction?)` | Asserts the row exists, compares `rowversion`, increments it, refreshes `updatedAt`, writes an audit entry |
| `getOneById(id, transaction?)` | Single row by primary key |
| `getOne(filter)` | Single row by loosely typed equality filter |
| `delete(id)` | Deletes; a foreign-key violation becomes `RecordIsUsedException` |
| `findAllPaginated(options)` | Count plus page query, ordered by `createdAt` descending |
| `getOperations(id)` / `buildOperations(record)` | Which status operations are legal now |
| `buildAuditTrailExplanation(entry)` | Human sentence describing a change |
| `buildAuditSource(recordId)` | Provenance object for `withAuditSource` |

Hooks subclasses override:

| Hook | Purpose |
|---|---|
| `buildSearchWhereClause(searchParam, options)` | Return a `SQL` where clause, or `undefined` for no filter |
| `getReadableColumnName(columnName)` | Map `customerName` to `Customer Name` in audit text |
| `buildOperations(record)` | Declare legal operations per status |

`compareRowVersion(current, incoming)` is a standalone export for use before an operation.

### 4.2 BaseController

Every top-level resource controller extends it and calls `super(service, '<Entity Display Name>')`.

| Method | Purpose |
|---|---|
| `getAuditTrails(req, res)` | Serves `GET /<resource>/:id/audit-trail`; validates the record, fetches the last 10 entries, appends an explanation |
| `extractRecordId(req)` | Finds the route param ending in `Id` |
| `extractPagination(req)` | Reads and sanitizes `searchParam`, parses `page` and `limit` |
| `sanitizeSearchParam(param)` | Strips `< > % ' " \` ;` |

Child-resource controllers deliberately do not extend it, because `extractRecordId` would pick the
wrong parameter when a route carries both a parent and a child id.

### 4.3 Exceptions and the error middleware

| Exception | HTTP |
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

`errorMiddleware` logs every exception with pino. With a `statusCode` it replies with that status
and `{ code, message, message }`. Without one it replies `500`.

Because every failure is an exception, controllers carry no `try/catch`.

### 4.4 Response envelope

`src/responseBuilder.ts` builds every response:

```
{ code: 200, message: 'OK', ...body }
```

`okWithBody`, `createdWithBody`, `badRequest`, `internalServerError`, `withStatusCode`.

`src/responseBuilder.ts` is the only response builder.

### 4.5 Service depth rule

A domain service calls another domain service at most one level deep, and only `SalesService` is
allowed to do so. Every service it injects — `SalesItemService`, `ItemService`,
`PaymentChannelService`, `SalesPaymentService`, `CustomerService` — is a leaf that calls no domain
service itself.

```
SalesService  ->  SalesItemService      (leaf)
              ->  ItemService           (leaf)
              ->  PaymentChannelService (leaf)
              ->  SalesPaymentService   (leaf)
              ->  CustomerService       (leaf)
```

Everything else is a leaf. If a feature seems to need a second hop, that hop moves to the
controller, which may call as many services as it needs. `SalesItemController.getSalesItems` is the
worked example: it lists lines through `SalesItemService` and attaches each line's item through
`ItemService` without either service knowing about the other.

The single exception is `BaseService` calling `AuditTrailService`, which is framework
infrastructure rather than a domain service.

### 4.6 Concurrency

`rowversion` is the optimistic lock. It is `1` on insert, incremented on every update, and compared
before every write. A stale client gets `409 Record has been modified by another user`.

---

## 5. Audit trail

Table `audit_trail_tbl`. Append-only. Written automatically by `BaseService.save` and
`BaseService.update`; domain code never writes to it directly.

Columns: `model`, `service_name`, `package_name`, `record_id`, `action`, `old_record`, `new_record`
(JSON text), `user_id`, `username`, plus five provenance columns.

Provenance has two layers:

1. **Request origin** — `jwtMiddleware` records `source_url` (`req.originalUrl`) and
   `source_menu_url` (the `X-Menu-Url` header) on every entry.
2. **Originating record** — `withAuditSource(source, callback)` from `utils/RequestContext` attaches
   `source_id`, `source_service_name` and `source_package_name`. It uses a fresh
   `AsyncLocalStorage` store, so the scope unwinds on its own and survives inside `db.transaction`.

Example from `SalesService.confirm`: the loop that updates item quantities is wrapped in
`withAuditSource`, so each item audit entry says the change came from that sales id. The sales row
update happens outside the scope, so the sales entry carries no source.

### Reading the audit trail

`GET /<resource>/:id/audit-trail` returns the last 10 entries, each with an `explanation`.

| Action | Explanation |
|---|---|
| `save` | empty |
| anything else | `Username <username> do <action>, <Column> changed from <old> to <new>, ...` |

`id`, `rowversion`, `createdAt` and `updatedAt` are excluded from the diff. Improve wording only via
`getReadableColumnName`.

---

## 6. Pagination

Every list endpoint is paginated.

- Input: `PaginationOptions = { page?, limit?, searchParam? }`, defaults `1` and `10`.
- Output: `PaginatedResult<T> = { data: T[], pagination: { page, limit, total, totalPages } }`.
- Implementation: `findAllPaginated`, ordered by `createdAt` descending.

A service may enrich rows by mapping `data` and returning `{ data: enriched, pagination }`, but it
never does so by calling another domain service. When enrichment needs a second service, the
controller performs it — see `SalesItemController.getSalesItems`.

---

## 7. Routing

Private routers, all behind `jwtMiddleware`:

| Prefix | Router | Notes |
|---|---|---|
| `/login` | `login.routes.ts` | `POST /` is public |
| `/user` | `user.routes.ts` | `POST /` and `POST /authenticate` are public |
| `/items` | `item.routes.ts` | children: `image`, `audit-trail` |
| `/category` | `category.routes.ts` | starter CRUD example |
| `/city` | `city.routes.ts` | children: district, sub-district |
| `/district` | `district.routes.ts` | |
| `/sub-district` | `subDistrict.routes.ts` | |
| `/customer` | `customer.routes.ts` | |
| `/payment-channel` | `paymentChannel.routes.ts` | |
| `/sales` | `sales.routes.ts` | advanced example; children below |

Sales children, all owned by the sales router:

```
GET    /sales/:salesId/operation                    legal operations now
POST   /sales/:salesId/operation                    perform an operation
GET    /sales/:salesId/item                         list lines
GET    /sales/:salesId/item/:salesItemId            one line, with item
POST   /sales/:salesId/item                         add line
PUT    /sales/:salesId/item/:salesItemId            edit line
DELETE /sales/:salesId/item/:salesItemId            delete line
GET    /sales/:salesId/sales-payment                list payments
POST   /sales/:salesId/sales-payment                add payment
GET    /sales/:salesId/audit-trail                  audit trail
```

Public, unauthenticated, mounted before the auth middleware:

```
GET /v1/items
GET /v1/items/:itemId
```

`jwtMiddleware` skips exactly `POST /login`, `POST /user` and `POST /user/authenticate`.

---

## 8. The two examples

### 8.1 Category — copy this for a simple resource

```
models/Category.ts                  table + columns
services/CategoryService.ts         getAll, buildSearchWhereClause, getOne, create, update, getReadableColumnName
controllers/CategoryController.ts   CRUD handlers + validation + duplicate checks
routes/category.routes.ts           dependency wiring + router
```

Teaches: model conventions, base service delegation, base controller inheritance, search override,
pagination, audit trail exposure, response envelopes, exception usage.

### 8.2 Sales — copy this for a resource with a lifecycle

```
models/Sales.ts                     header, FK to customer, denormalized customer snapshot
services/SalesService.ts            status flow, operations, transaction code generation,
                                    cross-service side effects, audit sources
controllers/SalesController.ts      transaction boundary for multi-row writes
routes/sales.routes.ts              full dependency wiring + nested children
```

Teaches: status constants split into `constant/status/` and `constant/action/`, the
`Record<string, Operation>` map, `buildOperations`, `operation()` dispatch with
`compareRowVersion`, per-operation methods that re-check status, calling `super.update` to bypass a
guarded `update`, controller-owned transactions, `withAuditSource`, and generating a daily-resetting
sequence number with `SELECT ... FOR UPDATE`.

Sales flow: `CREATED` -> `CONFIRMED` -> `WAITING FOR PAYMENT` -> `PAID` -> `ON DELIVERY` ->
`DELIVERED` -> `CLOSED`, with `CANCELLED` reachable from `CREATED`, `WAITING FOR PAYMENT` and
`ON DELIVERY`.

Operations: `confirm`, `waitForPayment`, `pay`, `deliver`, `delivered`, `close`, `cancel`.

Side effects:

| Operation | Effect |
|---|---|
| `confirm` | `quantityOnHold += qty`, `quantitySellable -= qty` per line |
| `delivered` | `quantityOnHold -= qty`, `quantityOnHand -= qty` per line |
| `pay` | resolves the payment channel, inserts a `sales_payment_tbl` row, sets `PAID` and `paymentDate` |
| `deliver` | sets `ON_DELIVERY` and `deliveryDate` |

The transaction code is `TAKEONE-<yyyymmdd>-<nnn>`, resetting per order date. The sequence is read
with `FOR UPDATE` inside the create transaction. An index on `order_date` is required for the
empty-set gap lock to take effect.

---

## 9. Supporting modules

Kept because the examples use them, and useful as further references:

| Module | Why it is here |
|---|---|
| `Item` | Sales lines reference items; a pure leaf service |
| `ItemImage` | File upload: multer memory storage, sharp compression, thumbnail exclusivity |
| `Customer` | Master data with a derived field built in the model (`buildCustomer` -> `fullName`) |
| `City` / `District` / `SubDistrict` | Reference data with chained FKs |
| `PaymentChannel` | Resolved during sales `pay` |
| `User` | Auth: bcrypt hashing, JWT issuance, token validation |

---

## 10. Conventions at a glance

| Area | Rule |
|---|---|
| Models | PascalCase keys, snake_case columns, `*_tbl` tables, always `id`/`createdAt`/`updatedAt`/`rowversion` |
| Services | extend `BaseService`, `transaction?: any` as last parameter on every write |
| Controllers | extend `BaseController` for top-level resources, none for children |
| Writes | always through `save`/`update`, never raw `db.update` on domain tables |
| Transactions | opened in the controller, handle passed down to the service |
| Errors | throw a domain exception, never `try/catch` |
| Lists | always through `findAllPaginated` |
| Audit | automatic, improved only via `getReadableColumnName` and `withAuditSource` |
| Comments | none |
| Classes | only controllers and services |

---

## 11. Adding a new resource

1. Create the model in `src/models/`.
2. Create the service in `src/services/` extending `BaseService`.
3. Create the controller in `src/controllers/` extending `BaseController`.
4. Create the router in `src/routes/`.
5. Register it in `src/routes/index.routes.ts`.
6. Register the table name in `src/constant/ModelNames.ts` if foreign keys can reference it.
7. Type-check.

The agent skill `.opencode/skills/expressjs-drizzle-framework/SKILL.md` contains the full copy-ready
templates and the reasoning behind each rule.
