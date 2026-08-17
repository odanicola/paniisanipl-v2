# Paniisan IPL — Development Plan

**Version:** 1.0.0  
**Status:** Implementation Roadmap  
**Architecture:** Self-hosted Docker

---

# 1. Goal

Build the Paniisan IPL MVP incrementally using an AI coding agent.

The agent must work in small, testable milestones.

Do not ask the agent to implement the entire application in one task.

---

# 2. Working Method

For every milestone:

```text
Requirement
    |
    v
Task
    |
    v
AI Agent
    |
    v
Implementation
    |
    v
Validation
    |
    v
Human Review
    |
    v
Commit
```

A milestone is not complete until its acceptance criteria pass.

---

# 3. Phase 0 — Repository Foundation

## 0.1 Create repository

Deliverables:

- Git repository
- Next.js application
- TypeScript
- App Router
- Tailwind CSS

Acceptance:

- application starts locally
- homepage renders
- TypeScript passes
- lint passes

---

## 0.2 Add project documentation

Create:

```text
docs/PRD.md
docs/TECHNICAL-DESIGN.md
docs/DEVELOPMENT-PLAN.md
AGENTS.md
README.md
```

Acceptance:

- documentation is committed
- AI agent can use it as project context

---

## 0.3 Docker foundation

Create:

```text
Dockerfile
docker-compose.yml
.dockerignore
.env.example
```

Services:

```text
app
db
minio
```

Acceptance:

```bash
docker compose config
docker compose up -d
docker compose ps
```

All required services are healthy/reachable.

---

# 4. Phase 1 — MariaDB + Prisma

## 1.1 Prisma setup

Install Prisma and Prisma Client.

Configure MariaDB connection.

Acceptance:

```bash
npx prisma validate
```

passes.

---

## 1.2 User model

Implement:

```text
User
```

Fields:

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

Constraints:

- unique email
- default role = user
- default isActive = true

---

## 1.3 Payment models

Implement:

```text
Transaction
PaymentType
TransactionPaymentType
```

Seed:

```text
sosial
sampah
keamanan
```

---

## 1.4 Prisma migrations

Create initial migration.

Acceptance:

- migration succeeds
- clean database can be created from migrations
- Prisma Client can query database

---

# 5. Phase 2 — Authentication

## 2.1 Password hashing

Implement password hashing.

Acceptance:

- plaintext password is never stored
- password verification works

---

## 2.2 Registration

Route:

```text
/register
```

Fields:

- full name
- house number
- email
- password

Acceptance:

- valid registration creates user
- default role is `user`
- duplicate email rejected
- invalid data rejected

---

## 2.3 NextAuth login

Route:

```text
/login
```

Acceptance:

- valid credentials create session
- invalid credentials rejected
- disabled users cannot login

---

## 2.4 Session

Session exposes:

```text
id
role
isActive
name
email
```

Acceptance:

- server can identify current user
- role is available for authorization

---

# 6. Phase 3 — Authorization

## 3.1 Authentication helper

Implement:

```text
requireAuth()
```

---

## 3.2 Role helpers

Implement:

```text
requireRole()
```

---

## 3.3 User ownership

Implement transaction ownership checks.

Acceptance:

- user A cannot access user B's transaction
- officer can access all transactions
- administrator can access all transactions

---

# 7. Phase 4 — MinIO

## 4.1 MinIO client

Create:

```text
src/lib/minio/
```

Implement S3-compatible connection.

Acceptance:

- application can connect to MinIO
- bucket exists

---

## 4.2 Receipt upload

Implement private receipt upload.

Object key:

```text
receipts/{userId}/{transactionId}/{filename}
```

Acceptance:

- JPG works
- PNG works
- WEBP works
- >5 MB rejected
- invalid file type rejected

---

## 4.3 Presigned URLs

Implement private object access.

Acceptance:

- authorized user can view their receipt
- officer/admin can view receipts
- unauthenticated user cannot directly access private receipt
- URL expires

---

## 4.4 Avatar storage

Implement:

```text
avatars/{userId}/{filename}
```

Acceptance:

- upload works
- replace works
- private object access works

---

# 8. Phase 5 — User Payment Submission

## 5.1 Payment type selection

UI supports multiple selections:

```text
Sosial
Sampah
Keamanan
```

Acceptance:

- at least one type required
- multiple types allowed

---

## 5.2 Receipt upload UI

Implement:

- file picker
- drag/drop
- image preview
- validation

---

## 5.3 OCR

Implement Tesseract.js.

Extract:

- amount
- transfer date

Acceptance:

- OCR runs on supported images
- failure does not block manual correction
- user can edit OCR results

---

## 5.4 Preview

Display:

- receipt
- amount
- transfer date
- payment types

---

## 5.5 Submit transaction

Server creates:

```text
Transaction
TransactionPaymentType
```

with:

```text
status = pending
```

Acceptance:

- transaction stored
- receipt stored in MinIO
- user owns transaction
- payment types stored correctly

---

# 9. Phase 6 — User History

Route:

```text
/dashboard/user
```

Display:

- date
- amount
- payment types
- status
- receipt

Acceptance:

- user sees own transactions
- user never sees another user's transactions

---

# 10. Phase 7 — Officer Dashboard

Route:

```text
/dashboard/admin
```

Stat cards:

1. active users
2. pending transactions
3. current-month approved income
4. total approved income

Acceptance:

- values come from database
- pending count is correct
- income counts only approved transactions

---

# 11. Phase 8 — Transaction Management

Route:

```text
/dashboard/admin/transactions
```

Implement:

- transaction table
- month filter
- year filter
- house-number search
- receipt preview
- approve
- reject

Acceptance:

- officer can approve
- officer can reject
- administrator can approve
- administrator can reject
- normal user cannot access admin page

---

# 12. Phase 9 — User Management

Route:

```text
/dashboard/admin/users
```

Implement:

- user list
- active/inactive state
- disable user
- role management

Rules:

- officer can disable
- administrator can disable
- only administrator can change role

Acceptance:

- unauthorized role change rejected server-side
- disabled account cannot login

---

# 13. Phase 10 — Profile

Route:

```text
/dashboard/profile
```

Implement:

- edit full name
- edit house number
- change password
- upload avatar
- replace avatar

Acceptance:

- user can modify own profile
- password change requires appropriate verification
- avatar stored in MinIO

---

# 14. Phase 11 — PDF Reporting

Implement:

```text
jsPDF
jspdf-autotable
```

Filters:

- month
- year

Report:

- print date
- active filters
- transfer date
- name
- house number
- payment types
- amount

Acceptance:

- only approved transactions included
- filter works
- PDF downloads successfully

---

# 15. Phase 12 — Security Hardening

Review:

- authentication
- authorization
- ownership
- upload validation
- MinIO access
- environment variables
- database exposure
- production errors
- session behavior

Acceptance:

- no known critical authorization bypass
- secrets are server-side
- receipts are private
- database is not publicly exposed

---

# 16. Phase 13 — Testing

## Unit

Test:

- amount parser
- date parser
- validation
- authorization helpers

## Integration

Test:

- registration
- login
- disabled account
- transaction creation
- ownership
- approval
- rejection
- role change

## E2E

Test:

```text
Register
→ Login
→ Submit payment
→ Officer login
→ Review
→ Approve
→ Dashboard
→ PDF
```

---

# 17. Phase 14 — Production Docker

Create production-ready Docker image.

Acceptance:

- clean build succeeds
- application starts
- MariaDB starts
- MinIO starts
- migrations deploy
- persistent data survives restart

---

# 18. Phase 15 — Backup

Implement documented backup procedure.

At minimum:

```text
MariaDB backup
MinIO backup
environment/secrets backup
```

Document restore procedure.

---

# 19. Phase 16 — Production Deployment

Production topology:

```text
HTTPS
  |
  v
Reverse Proxy
  |
  v
Next.js
  |
  +--> MariaDB
  |
  +--> MinIO
```

Acceptance:

- HTTPS works
- application accessible through domain
- database is private
- MinIO console is restricted
- backups exist

---

# 20. Recommended Git Milestones

Suggested commits:

```text
feat: initialize nextjs application
feat: add docker development environment
feat: add prisma and mariadb schema
feat: add nextauth authentication
feat: add authorization layer
feat: add minio storage
feat: add payment submission
feat: add ocr receipt processing
feat: add user transaction history
feat: add officer transaction management
feat: add dashboard metrics
feat: add user management
feat: add profile management
feat: add pdf reporting
test: add authentication and transaction tests
chore: production docker hardening
docs: add deployment and backup documentation
```

---

# 21. AI Agent Task Granularity

Prefer tasks that can be completed in one focused session.

Good:

```text
Implement the User Prisma model and migration.
```

Good:

```text
Implement the MinIO client and a server-side receipt upload helper.
```

Bad:

```text
Build the entire payment system.
```

Bad:

```text
Finish the application.
```

---

# 22. Human Review Gates

The project owner should review after:

### Gate 1

Docker + MariaDB + MinIO

### Gate 2

Authentication

### Gate 3

Payment submission

### Gate 4

Officer approval

### Gate 5

User management

### Gate 6

Production deployment

Do not allow the agent to continue through a security-sensitive gate without review.

---

# 23. MVP Completion Criteria

MVP is complete when all PRD MVP requirements are functional:

- registration/login
- role handling
- payment submission
- multiple payment types
- receipt upload
- OCR
- preview/edit
- pending transaction
- officer/admin validation
- personal history
- PDF export
- administrator role management
- responsive UI
- self-hosted Docker deployment
- MariaDB persistence
- MinIO persistence

---

# 24. Post-MVP Roadmap

After MVP:

```text
v1.1 notifications
v1.2 outstanding payments
v1.3 analytics
v2.0 PWA/mobile
v2.1 WhatsApp/Telegram
v3.0 expense tracking
```
