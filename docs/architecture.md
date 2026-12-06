# Dosly: architecture overview

A short tour of how Dosly is put together and why. The source is private; this page describes the design.

## Layout

A pnpm and Turborepo monorepo:

| Package | Role |
| --- | --- |
| `apps/web` | Next.js app, App Router, Tailwind, shadcn/ui, right-to-left Arabic by default |
| `apps/api` | NestJS on Fastify: REST, Socket.IO, provider webhooks |
| `apps/worker` | BullMQ workers: webhook processing, scheduled publishing, retries, media, sweeps |
| `packages/db` | TypeORM entities, migrations, query helpers (PostgreSQL) |
| `packages/core` | Business logic shared by the API and the worker |
| `packages/shared` | Crypto, roles and permissions, validation schemas, provider clients |

The web app does not read the server's secrets on purpose. Only the API and worker load the root environment file.

## Decisions and reasons

| Topic | Decision | Reason |
| --- | --- | --- |
| API framework | NestJS on Fastify | A fixed structure (controllers, guards, filters) with Fastify's speed |
| Database | Self-hosted PostgreSQL | No vendor lock-in, data stays under my control |
| ORM | TypeORM, migrated from Prisma | Same tables, so no data move; explicit null handling in queries so a missing id cannot widen a query to every row |
| Multi-tenancy | One database, `agencyId` on every row, mandatory check in the API layer | Simpler to operate than a database per agency, enough for hundreds of agencies |
| Auth | Own sessions in PostgreSQL, httpOnly cookie, hashed tokens, scrypt passwords, four roles | Small, fully understood code with no large dependency |
| Secrets at rest | Provider tokens encrypted with AES-256-GCM, key only in the environment | A leaked database does not leak access |
| Webhooks | Verify signature, store, answer 200 at once, process in a queue | Providers retry when slow; a queue absorbs bursts |
| Real-time | Socket.IO with a Redis adapter | Messages appear instantly and the API can run in several instances |
| Media | One storage interface: disk first, object storage later with no code change | Easy to move as the product grows |
| Tests | Vitest for logic and API behavior | Fast feedback, with tests that try to break tenant isolation |

## Four surfaces

Agency dashboard, client portal, admin, and a public demo. Each has separate sessions, cookies and tables, so a session of one kind never opens another kind's routes. Support sign-ins and suspended or expired agencies are read-only at the API level.

## Webhooks and queues

1. A provider sends an event.
2. The API verifies the signature and stores the raw event with a unique id.
3. The API answers 200 immediately.
4. A worker picks the event from the queue and processes it.

Because events carry a unique id, duplicates and retries are harmless. Message status only moves forward (sent, delivered, read), even when events arrive out of order. Media from customers is downloaded by workers into private storage and served only after the API checks that the requester belongs to the same agency and is assigned to that client.

## Scaling readiness

- **Stateless API.** Sessions live in PostgreSQL and real-time goes through Redis, so several API instances can run behind a load balancer.
- **Independent workers.** Workers scale without touching the API.
- **Indexes** on every heavy query, and **cursor pagination** for messages and conversations, so lists stay fast with millions of rows.
- **Rate limiting** on sign-in and sign-up.
- Next steps when needed: read replica, connection pooler, monthly partitioning of the message table, object storage for media.

## Integrations, at a glance

Dosly connects to Meta's messaging and Pages APIs for inbox, posts and comments, and reads ad accounts with read-only permission. Provider calls are isolated in shared packages, throttled by usage headers, and retried safely. The details of these integrations are not part of this public page.

## Demo mode

A flag turns every provider into a simulator that sends events in the real payload shape through the real pipeline. Visitors get a private agency with fake clients, conversations and posts, which is deleted after 24 hours. It is blocked from running on any instance with real agencies.

## Testing and delivery

- About 30 API test files covering inbox, posts, ads, orders, billing, security, portal, admin and more, plus package tests.
- Tests run on a separate database and refuse any database whose name does not end in `_test`.
- GitHub Actions runs lint, type checks and tests; a second workflow scans for secrets.
- Environment variables are validated at startup per process.
