# Dosly (دوسلي)

**An Arabic-first dashboard for marketing agencies: every client's WhatsApp, Messenger and Instagram inbox, scheduled Facebook and Instagram posts, client approvals and reports, in one place.**

Built end to end by [Kerollos Zaher](https://www.linkedin.com/in/kerollos-zaher/): product, UI, API, workers, database and tests.

> **About this repository.** Dosly is a commercial product, so its source code is private. This repo is the public case study: what it does, how it is built, the decisions behind it, and a few small code examples that show how I work. The examples are rewritten for this page. They are not copies of production files. Happy to walk through the real code in an interview or a call.

![Dosly, today screen](assets/today.png)

## The problem

A marketing agency runs many small clients at once. Each client's customers write on WhatsApp, Messenger and Instagram, posts need scheduling and approval, and the client wants a monthly report. Agencies end up juggling a dozen phones, tabs and spreadsheets. Dosly puts it all on one screen, in Arabic, right-to-left, with roles for the team.

## Four surfaces, one API

| Surface | Who uses it | What they do |
| --- | --- | --- |
| Agency dashboard | The agency team (owner, manager, moderator, writer) | Shared inbox, post calendar, clients, ads monitoring, orders, billing |
| Client portal | The agency's client, through a one-time link | Approve posts, read the monthly report |
| Admin | Dosly staff, with a password and an authenticator code | Agencies, plans, payments, suspension, health |
| Demo | Anyone | A private sandbox with fake clients and conversations, deleted after 24 hours |

Each surface has its own sign-in, its own session table and its own cookie. A session of one kind can never open another kind's routes.

## Screens

### Agency dashboard

| | |
| --- | --- |
| ![Inbox](assets/inbox.png) | ![Inbox with AI reply](assets/inbox-ai-reply.png) |
| Shared inbox across WhatsApp, Messenger and Instagram | AI-suggested reply the agent can edit before sending |
| ![Post calendar](assets/calendar.png) | ![Post composer](assets/post-composer.png) |
| Post calendar with an approval flow | Post composer with per-channel preview |
| ![Today](assets/today.png) | ![Comments](assets/comments.png) |
| Today: what needs attention across all clients | Comment moderation from every page |
| ![Lead ads](assets/lead-ads.png) | ![Ads alerts](assets/ads-alerts.png) |
| Lead ads captured into the customer list | Ad spend alerts |
| ![Orders](assets/orders.png) | ![Invoices](assets/invoices.png) |
| Orders and payment confirmation | Invoices and payment follow-up |
| ![Customers](assets/customers.png) | ![Clients](assets/clients.png) |
| Customer records | Clients and their connected channels |
| ![Packages](assets/packages.png) | ![Channels](assets/channels.png) |
| Service packages | Channel connections |
| ![Team and roles](assets/team-roles.png) | ![Activity log](assets/activity-log.png) |
| Team members and role-based access | Activity log of who did what |

### Client portal

| | |
| --- | --- |
| ![Portal home](assets/portal-home.png) | ![Portal report](assets/portal-report.png) |
| Client home: posts waiting for approval | Monthly performance report |
| ![Portal billing](assets/portal-billing.png) | |
| Billing and invoices | |

### Admin

| | |
| --- | --- |
| ![Admin overview](assets/admin-overview.png) | ![Admin agencies](assets/admin-agencies.png) |
| Platform overview | Agencies on the platform |

### Landing pages

![Landing page hero](assets/landing-hero.png)

Agencies can build landing pages for their clients ([full page](assets/landing-full.jpg), [list](assets/landing-pages.png)).

### Dark mode and mobile

| | |
| --- | --- |
| ![Dark today](assets/dark-today.png) | ![Dark inbox](assets/dark-inbox.png) |
| Dark mode: Today | Dark mode: Inbox |

| | | | |
| --- | --- | --- | --- |
| ![](assets/mobile-today.png) | ![](assets/mobile-inbox.png) | ![](assets/mobile-calendar.png) | ![](assets/mobile-portal.png) |
| Today | Inbox | Calendar | Client portal |

The interface is Arabic-first and right-to-left; the captions above are in English. All screenshots come from the built-in demo, which uses fake data only.

## What it does

- **Unified inbox.** WhatsApp, Messenger and Instagram messages and comments, with assignment, voice notes, images, templates and the 24-hour reply window handled for you.
- **Content calendar.** Schedule Facebook and Instagram posts, with writer to manager approval and client sign-off.
- **Client portal and reports.** One-time-link access for the agency's clients.
- **Ads monitoring.** Read-only view of campaign health and daily numbers, with alerts.
- **Orders, billing and broadcasts.** Store orders, invoices and payments for the agency's own clients, and controlled WhatsApp broadcasts.
- **Landing pages.** Build and publish simple pages for a client's offers, with lead capture.
- **AI assistant.** Draft replies in Egyptian Arabic, always with a human clicking send.
- **Roles and audit.** Four team roles, a permission matrix, and an activity log.

## Stack

| Area | Choice |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind, shadcn/ui, RTL Arabic by default |
| API | NestJS on Fastify, REST, Socket.IO for real-time |
| Background work | BullMQ workers (webhook processing, scheduled publishing, retries, media handling) |
| Data | PostgreSQL with TypeORM and migrations, Redis |
| Monorepo | pnpm workspaces and Turborepo, shared packages for DB, core logic and schemas |
| Quality | Vitest (about 30 API test files plus package tests), GitHub Actions CI, secret scanning, Dependabot |

## Decisions I made

1. **One database, `agencyId` on every row.** Simpler to run than a database per agency, and enough for hundreds of agencies. The risk is a forgotten filter, so every query goes through a scoped helper that refuses to run without an `agencyId` (see the [example](docs/excerpts/tenant-isolation.ts)).
2. **Own sessions in PostgreSQL, not an auth library.** Session tokens are stored as hashes, passwords use scrypt at current cost settings with transparent upgrades, and the code stays small and fully understood.
3. **Answer webhooks instantly, process them in a queue.** Providers resend when you are slow. Events are stored with a unique id, acknowledged at once, and handled by workers, so retries and duplicates are harmless (see the [example](docs/excerpts/webhook-idempotency.ts)).
4. **Encrypt provider tokens at rest.** Tokens are stored with AES-256-GCM and the key lives only in the environment, so a leaked database does not leak access (see the [example](docs/excerpts/token-encryption.ts)).
5. **A demo mode that runs the real code.** Simulated providers send events with the real payload shape through the real pipeline, so the demo is a true test bed and not a slideshow.
6. **Arabic first.** Right-to-left layout, Egyptian Arabic copy, and an interface designed around how agencies there actually work.

More detail in [docs/architecture.md](docs/architecture.md).

## Quality and security

- Every tenant-owned query is scoped by agency, with tests that try to cross that line.
- Webhooks are signature-verified, stored, and processed idempotently.
- Suspended agencies, expired trials and support sign-ins are read-only at the API level.
- Environment variables are validated at startup, and a missing value stops the process with a clear list (names only, never values).
- Tests never touch the development database.
- CI runs lint, type checks and tests, plus secret scanning on every change.

## Contact

Kerollos Zaher, Senior Frontend Developer, Cairo.
[LinkedIn](https://www.linkedin.com/in/kerollos-zaher/) · [GitHub](https://github.com/kerollos0)

Source code is private. Full walkthroughs available on request.
