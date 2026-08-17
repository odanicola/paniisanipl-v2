# Paniisan IPL — Technical Design

**Document:** Technical Design Document  
**Version:** 1.0.0  
**Status:** Draft / Implementation Baseline  
**Based on:** Paniisan IPL PRD v1.0.0, dated 17 August 2026  
**Architecture:** Self-hosted Docker

---

## 1. Purpose

This document translates the Paniisan IPL Product Requirements Document into an implementation-ready technical architecture.

The system will replace the original Supabase-based architecture with:

- Next.js 16 — frontend and backend application
- NextAuth.js — authentication/session management
- MariaDB — relational database
- Prisma — ORM and database migrations
- MinIO — private S3-compatible object storage
- Tesseract.js — OCR
- jsPDF + jspdf-autotable — PDF reporting
- Docker + Docker Compose — local and production containerization

The PRD remains the product source of truth. This document defines the technical implementation decisions needed to build it.

---

## 2. Source Requirements

The PRD defines three roles:

- administrator
- officer
- user

It defines payment reporting, OCR, transaction validation, personal history, PDF reporting, user management, profile management, dashboard metrics, responsive UI, accessibility, and self-hosted infrastructure requirements.

The original PRD used Supabase Auth, PostgreSQL, Supabase Storage, and database RLS. This technical design replaces those dependencies with the self-hosted components requested by the project owner.

Important architectural consequence:

> MariaDB + Prisma does not provide the PostgreSQL/Supabase RLS model used in the original PRD. Data isolation will therefore be enforced by server-side authorization and scoped Prisma queries.

---

# 3. Architecture Overview

```text
                           Internet
                              |
                              v
                    +-------------------+
                    | Reverse Proxy     |
                    | HTTPS / TLS       |
                    +---------+---------+
                              |
                              v
                    +-------------------+
                    | Next.js App       |
                    | App Router        |
                    | TypeScript        |
                    +----+----+----+----+
                         |    |    |
             +-----------+    |    +----------------+
             |                |                     |
             v                v                     v
      +-------------+   +------------+       +-------------+
      | NextAuth.js |   |  Prisma    |       | MinIO       |
      | Sessions    |   | ORM        |       | S3 Storage  |
      +-------------+   +-----+------+       +-------------+
                              |
                              v
                       +-------------+
                       | MariaDB     |
                       | Application |
                       | Database    |
                       +-------------+
```

Tesseract.js runs in the browser for the initial MVP OCR flow unless implementation/testing demonstrates that server-side OCR is necessary.

---

# 4. Architecture Principles

## 4.1 Self-hosted first

Do not introduce Supabase, Firebase, PostgreSQL, or another managed backend service unless the project owner explicitly approves a change.

## 4.2 Database access through Prisma

Application database access must go through Prisma Client.

Do not construct raw SQL unless Prisma cannot reasonably support the required operation and the change is reviewed.

## 4.3 Private object storage

Receipt images and avatars are private by default.

Do not expose permanent public URLs for payment receipts.

Use short-lived MinIO presigned URLs.

## 4.4 Server-side authorization

Frontend route hiding is not a security mechanism.

Every protected mutation and data query must verify:

1. authenticated session
2. account is active
3. required role
4. resource ownership where applicable

## 4.5 Persistent data outside application containers

The Next.js container is disposable.

Persistent data belongs in:

- MariaDB persistent storage
- MinIO persistent storage

## 4.6 Small, reviewable changes

AI agents must implement one bounded task at a time and validate the result before moving to another task.

---

# 5. Runtime Components

## 5.1 `app`

Responsibilities:

- Next.js application
- App Router
- Server Components
- Client Components
- Server Actions / Route Handlers where appropriate
- NextAuth.js
- Prisma Client
- MinIO S3 client
- OCR integration
- PDF generation

Internal port:

```text
3000
```

## 5.2 `db`

MariaDB application database.

Internal port:

```text
3306
```

The database should not be publicly exposed in production.

## 5.3 `minio`

MinIO object storage.

S3 API:

```text
9000
```

MinIO Console:

```text
9001
```

The console is for infrastructure administration and should not be exposed publicly unless explicitly required.

## 5.4 Optional reverse proxy

Production may use a reverse proxy such as Nginx, Caddy, or another approved proxy.

Responsibilities:

- HTTPS
- TLS termination
- domain routing
- forwarding traffic to Next.js
- optional security headers

The proxy is not required for the initial local development milestone.

---

# 6. Docker Network

Create an internal Docker network:

```text
paniisan-network
```

Communication:

```text
app -> db:3306
app -> minio:9000
```

The browser must never connect directly to MariaDB.

The browser should not require direct access to MinIO for private objects; the application generates presigned URLs.

---

# 7. Docker Volumes

Required persistent volumes:

```text
mariadb_data
minio_data
```

Expected behavior:

```text
docker compose down
docker compose up -d
```

must not delete application data.

Do not use `docker compose down -v` in normal development workflows unless intentionally resetting the environment.

---

# 8. Environment Configuration

Use `.env.example` as the documented template.

Example variables:

```env
NODE_ENV=development

DATABASE_URL=mysql://paniisan:change-me@db:3306/paniisan

AUTH_SECRET=change-me
AUTH_URL=http://localhost:3000

MINIO_ENDPOINT=minio
MINIO_PORT=9000
MINIO_ACCESS_KEY=change-me
MINIO_SECRET_KEY=change-me
MINIO_BUCKET=paniisan
MINIO_USE_SSL=false
```

Exact NextAuth environment naming must follow the chosen NextAuth.js version and implementation.

Rules:

- never commit production secrets
- never expose server secrets through `NEXT_PUBLIC_*`
- keep MinIO credentials server-side
- keep database credentials server-side

---

# 9. Project Structure

Recommended structure:

```text
paniisan-ipl/
├── docs/
│   ├── PRD.md
│   ├── TECHNICAL-DESIGN.md
│   └── DEVELOPMENT-PLAN.md
│
├── src/
│   ├── app/
│   │   ├── login/
│   │   ├── register/
│   │   ├── dashboard/
│   │   │   ├── user/
│   │   │   ├── admin/
│   │   │   │   ├── transactions/
│   │   │   │   └── users/
│   │   │   └── profile/
│   │   └── api/
│   │
│   ├── components/
│   ├── lib/
│   │   ├── auth/
│   │   ├── prisma/
│   │   ├── minio/
│   │   ├── ocr/
│   │   ├── pdf/
│   │   └── validation/
│   │
│   └── middleware.ts
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

The exact folder names may be adjusted by the agent if required by the selected Next.js conventions, but architecture boundaries must remain.

---

# 10. Database Design

## 10.1 Entities

Core entities:

```text
User
Transaction
PaymentType
TransactionPaymentType
```

Potential future audit entities are intentionally deferred from MVP unless required by implementation.

## 10.2 User

Conceptual model:

```text
User
- id
- email
- passwordHash
- fullName
- houseNumber
- role
- isActive
- avatarObjectKey
- createdAt
- updatedAt
```

Constraints:

- `id` primary key
- `email` unique
- `role` defaults to `user`
- `isActive` defaults to `true`
- `passwordHash` is never returned to client code

## 10.3 Transaction

Conceptual model:

```text
Transaction
- id
- userId
- amount
- transferDate
- receiptObjectKey
- receiptOriginalName
- receiptMimeType
- receiptSize
- status
- approvedBy
- approvedAt
- rejectedBy
- rejectedAt
- createdAt
- updatedAt
```

Status:

```text
pending
approved
rejected
```

`approvedBy`, `approvedAt`, `rejectedBy`, and `rejectedAt` are technical additions for auditability. They are not explicitly required in the original PRD and should be treated as implementation enhancements.

## 10.4 PaymentType

```text
PaymentType
- id
- name
```

Seed values:

```text
sosial
sampah
keamanan
```

## 10.5 TransactionPaymentType

```text
TransactionPaymentType
- transactionId
- paymentTypeId
```

Composite primary key:

```text
(transactionId, paymentTypeId)
```

This replaces the original PostgreSQL `text[]` representation.

---

# 11. Database Indexes

Minimum expected indexes:

```text
User.email
User.houseNumber
User.isActive

Transaction.userId
Transaction.status
Transaction.transferDate
Transaction.createdAt
```

The agent should verify actual Prisma/MariaDB index syntax and avoid redundant indexes.

---

# 12. Prisma Migration Strategy

Development:

```bash
npx prisma migrate dev
```

Deployment:

```bash
npx prisma migrate deploy
```

Do not use `prisma db push` as the production schema migration mechanism.

Schema changes must be committed together with their Prisma migration files.

---

# 13. Authentication Architecture

Use NextAuth.js with a credentials-based login flow.

Conceptual flow:

```text
Browser
  |
  | email + password
  v
NextAuth.js
  |
  v
Prisma
  |
  v
MariaDB
  |
  v
User record
  |
  +-- verify password hash
  +-- verify isActive
  |
  v
Session
```

Registration:

```text
Register form
  |
  v
Validate input
  |
  v
Hash password
  |
  v
Prisma create User
  |
  v
role = user
isActive = true
```

The application should not rely on a database trigger for profile creation.

---

# 14. Session Data

The session should expose only data required for authorization and UI:

```text
user.id
user.role
user.isActive
user.name
user.email
```

Never expose:

```text
passwordHash
MINIO_SECRET_KEY
DATABASE_URL
AUTH_SECRET
```

to the browser.

---

# 15. Role-Based Authorization

Roles:

```text
user
officer
administrator
```

Authorization matrix:

| Operation | User | Officer | Administrator |
|---|---:|---:|---:|
| Own transactions | Yes | Yes | Yes |
| All transactions | No | Yes | Yes |
| Approve/reject | No | Yes | Yes |
| User list | No | Yes | Yes |
| Disable user | No | Yes | Yes |
| Change role | No | No | Yes |
| Profile | Yes | Yes | Yes |

Recommended server helpers:

```text
requireAuth()
requireActiveUser()
requireRole("officer")
requireRole("administrator")
```

These are conceptual names; the agent may choose equivalent names.

---

# 16. Resource Ownership

For normal users:

```text
transaction.userId === session.user.id
```

must be enforced in the database query.

Do not:

1. fetch arbitrary transaction by ID
2. check ownership only in the client

Preferred pattern:

```text
find transaction
WHERE id = requestedId
AND userId = currentUserId
```

This prevents horizontal privilege escalation.

---

# 17. MinIO Storage Architecture

Bucket:

```text
paniisan
```

Object layout:

```text
receipts/{userId}/{transactionId}/{filename}
avatars/{userId}/{filename}
```

Recommended metadata:

- content type
- original filename where useful
- size
- upload timestamp if required

Database stores object references, not binary data.

---

# 18. Receipt Upload Flow

```text
User selects file
      |
      v
Client validation
      |
      v
Server validation
      |
      +-- MIME type
      +-- extension
      +-- file size <= 5 MB
      |
      v
Generate transaction ID
      |
      v
Upload object to MinIO
      |
      v
Create transaction metadata
      |
      v
status = pending
```

The implementation must avoid orphaned objects.

If the database transaction fails after a MinIO upload, the server should attempt cleanup of the uploaded object.

If cleanup cannot be guaranteed atomically, orphan cleanup can be handled by a future maintenance job.

---

# 19. Presigned URL Flow

```text
Officer requests receipt
       |
       v
Server checks session + role
       |
       v
Server loads object key
       |
       v
MinIO presigned URL
       |
       v
Browser displays image
```

Suggested expiry:

```text
5 minutes
```

The exact expiry can be configurable.

---

# 20. OCR Architecture

Initial MVP:

```text
Browser
  |
  v
Tesseract.js
  |
  v
OCR text
  |
  v
Parser
  |
  +-- amount
  +-- transferDate
  |
  v
Preview form
```

OCR results are suggestions, not trusted financial records.

The user must be able to manually correct:

- amount
- transfer date

Before submission.

Server-side validation remains authoritative.

---

# 21. OCR Parsing

The parser should be isolated from the UI:

```text
src/lib/ocr/
├── extract-text.ts
├── parse-amount.ts
├── parse-date.ts
└── index.ts
```

The parser should be unit-testable with sample OCR strings.

Example input:

```text
Transfer
17/08/2026
Rp150.000
```

Expected:

```text
amount = 150000
transferDate = 2026-08-17
```

OCR parsing must fail gracefully.

---

# 22. Payment Submission

Final submission:

```text
User
 |
 v
Preview
 |
 v
Validate:
- payment types
- amount
- transfer date
- receipt reference
 |
 v
Prisma transaction
 |
 +-- Transaction
 +-- TransactionPaymentType
 |
 v
status = pending
```

The server must not trust client-provided role, user ID, or ownership values.

User identity comes from the authenticated session.

---

# 23. Transaction Approval

Approval:

```text
Officer/Admin
  |
  v
Authorization
  |
  v
Load pending transaction
  |
  v
Update:
status = approved
approvedBy = session.user.id
approvedAt = now
  |
  v
Commit
```

Reject:

```text
status = rejected
rejectedBy = session.user.id
rejectedAt = now
```

Only `pending` transactions should normally be transitionable by the approval action.

The server should reject invalid transitions such as:

```text
approved -> approved
rejected -> approved
```

unless a future business rule explicitly allows them.

---

# 24. Dashboard Queries

Dashboard metrics:

1. active users
2. pending transactions
3. current-month approved income
4. lifetime approved income

These should be calculated from MariaDB using Prisma aggregation rather than downloading all transactions to the browser.

---

# 25. PDF Architecture

```text
Officer/Admin
     |
     v
Apply filters
     |
     v
Server validates role
     |
     v
Prisma query
status = approved
     |
     v
Generate PDF
     |
     v
Download
```

The browser should not be trusted to provide the transaction dataset.

The server retrieves authoritative records.

---

# 26. Application Routes

Public:

```text
/login
/register
```

User:

```text
/dashboard/user
/dashboard/profile
```

Officer/Admin:

```text
/dashboard/admin
/dashboard/admin/transactions
/dashboard/admin/users
/dashboard/profile
```

Potential API/Route Handler endpoints should be created only where a Server Action or Server Component is not appropriate.

---

# 27. Server Components vs Client Components

Default:

> Prefer Server Components.

Use Client Components only when browser interactivity is required.

Likely Client Components:

- upload/dropzone
- OCR processing UI
- image preview
- interactive filters
- modal dialogs
- theme toggle
- form controls requiring client state

Likely Server Components:

- dashboards
- transaction tables where appropriate
- user management pages
- profile page initial data
- authenticated data fetching

---

# 28. Validation

Use a schema validation library such as Zod if it is adopted by the implementation.

Validation should exist at server boundaries.

Registration:

```text
email
password
fullName
houseNumber
```

Transaction:

```text
amount > 0
transferDate valid
paymentTypes >= 1
receipt valid
```

User management:

```text
role in allowed roles
```

---

# 29. Security Requirements

Minimum security requirements:

- password hashing
- secure session configuration
- server-side role checks
- server-side ownership checks
- private MinIO bucket
- presigned URLs
- upload size limits
- MIME/type validation
- database credentials only on server
- MinIO credentials only on server
- no secret values in client bundles
- HTTPS in production
- no public database port in production
- no public MinIO admin console in production

---

# 30. Error Handling

User-facing errors should be safe and actionable.

Do not expose:

- database connection strings
- SQL errors containing sensitive information
- stack traces in production
- MinIO credentials
- internal filesystem paths

Log detailed errors server-side.

Use consistent application errors for:

```text
UNAUTHORIZED
FORBIDDEN
NOT_FOUND
VALIDATION_ERROR
CONFLICT
STORAGE_ERROR
DATABASE_ERROR
```

Exact implementation can use typed errors or an equivalent pattern.

---

# 31. Observability

MVP:

- structured server logs
- startup logs
- database connection errors
- storage errors
- authentication failures
- transaction approval/rejection errors

Future:

- centralized logging
- uptime monitoring
- metrics
- error tracking

---

# 32. Backup

Back up:

```text
MariaDB
MinIO objects
application configuration/secrets
```

Minimum recovery requirement:

A clean Docker host should be able to restore:

1. MariaDB database
2. MinIO objects
3. environment configuration

and start the application again.

---

# 33. Testing Strategy

## Unit tests

Test:

- OCR amount parser
- OCR date parser
- authorization helpers
- validation schemas
- dashboard calculation helpers

## Integration tests

Test:

- registration
- login
- disabled account
- transaction creation
- transaction ownership
- approval/rejection
- role management
- MinIO upload

## End-to-end tests

Core flow:

```text
Register
 -> Login
 -> Upload receipt
 -> OCR
 -> Correct
 -> Submit
 -> Officer login
 -> Approve
 -> Verify dashboard
 -> Generate PDF
```

---

# 34. Definition of Done

A task is complete only when:

- implementation is complete
- no unrelated files were changed
- TypeScript passes
- lint passes where configured
- relevant tests pass
- Prisma schema/migrations are valid
- Docker services start when applicable
- acceptance criteria are satisfied
- documentation is updated when architecture changes

---

# 35. Production Deployment

Target:

```text
Internet
  |
  v
HTTPS Reverse Proxy
  |
  v
Next.js
  |
  +--> MariaDB
  |
  +--> MinIO
```

The production host should:

- use persistent storage
- use HTTPS
- restrict database access
- restrict MinIO Console
- use strong secrets
- have backups
- have restart policies
- have disk monitoring

---

# 36. Explicit Non-Goals for MVP

The following are not part of the initial implementation unless explicitly added:

- WhatsApp integration
- Telegram integration
- email notification
- expense tracking
- mobile native application
- advanced analytics
- automatic bank verification
- online payment gateway
- automated late-payment calculation

These remain aligned with the future roadmap in the PRD.

---

# 37. Architecture Decision Summary

| Concern | Decision |
|---|---|
| Application | Next.js 16 |
| Language | TypeScript |
| UI | Tailwind CSS v4 |
| Authentication | NextAuth.js |
| ORM | Prisma |
| Database | MariaDB |
| Storage | MinIO |
| Storage protocol | S3-compatible |
| OCR | Tesseract.js |
| PDF | jsPDF + jspdf-autotable |
| Containerization | Docker |
| Orchestration | Docker Compose |
| Authorization | Server-side RBAC + ownership checks |
| File privacy | Private MinIO + presigned URLs |
| DB migration | Prisma Migrate |
| Deployment | Self-hosted |

---

# 38. Open Decisions

These items should be confirmed before production but do not block the initial foundation:

1. Exact NextAuth.js version/API style.
2. Password hashing library/algorithm.
3. Whether a reverse proxy is bundled in the production Compose stack.
4. Backup destination and schedule.
5. Whether email/password recovery is needed in MVP.
6. Exact production domain.
7. Exact MariaDB version.
8. Exact MinIO image/version policy.
9. Whether OCR remains client-side after performance testing.
10. Whether a dedicated audit log table is required beyond approval/rejection metadata.
