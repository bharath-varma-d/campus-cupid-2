# Campus Cupid 2.0 — Find Your Connection.

A complete, production-quality full-stack **university dating and friendship platform** rebuilt from the ground up from the original Campus Cupid college matchmaking concept.

> **Note:** No original C source files were present in the workspace directory, so Campus Cupid 2.0 was architected and implemented cleanly from scratch while preserving the **Campus Cupid** name, tagline, and dual romantic + friendship college identity.

---

## Architecture & Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Backend:** Custom Node.js HTTP server (`server.ts`) mounting **Next.js API Routes** + authenticated **Socket.IO** real-time WebSocket engine on the same port
- **Database:** Prisma ORM with **SQLite** (`prisma/schema.prisma`) for zero-config local development and **PostgreSQL 16** (`prisma/schema.postgresql.prisma`) for Docker/production deployment
- **Optional Matching Microservice:** Python **FastAPI** (`services/matching-engine/`) with graceful fallback to the built-in TypeScript multi-factor engine
- **Caching / Scaling:** Redis adapter support for distributed rate limiting (`src/lib/rate-limit.ts`)
- **Security:** `bcryptjs` (12 rounds), `jose` HS256 JWTs backed by revocable DB `Session` records in `HttpOnly` cookies, strict server-side **18+ age gate**, Zod input validation, magic-byte image validation, CSP & security headers, RBAC admin protection, rate limiting, block filtering, and full audit logging

---

## All 19 Application Pages

1. **Landing Page** (`/`) — Branded hero, custom Cupid SVG logo, interactive preview, How It Works, Dating vs Friendship modes, Safety pillars, CTA & Footer
2. **Registration** (`/register`) — 18+ DOB enforcement, `.edu` campus badge hint, email verification flow
3. **Login** (`/login`) — Secure sign-in + dev-only demo account shortcuts
4. **Forgot / Reset Password** (`/forgot-password`, `/reset-password`, `/verify-email`)
5. **Onboarding** (`/onboarding`) — 4-step guided profile builder
6. **Profile Creation** (`/profile/create`) — Routes into guided onboarding
7. **Discover** (`/discover`) — Swipe-inspired Framer Motion stack + Grid toggle + live filters
8. **Dating Mode** (`/discover/dating`) — Rose/pink romantic matchmaking theme
9. **Friendship Mode** (`/discover/friendship`) — Violet/cyan platonic campus crew theme
10. **Detailed Profile** (`/profile/[id]`) — Gallery, full compatibility breakdown bars & disclaimer
11. **Likes** (`/likes`) — Incoming likes & sent likes tabs with one-tap match back
12. **Matches** (`/matches`) — Mode-filterable matches list, unmatch, block, report
13. **Chat** (`/chat`, `/chat/[conversationId]`) — Real-time Socket.IO chat, typing indicators, read receipts, online dots, emoji picker, icebreakers, delete message
14. **Notifications** (`/notifications`) — Live alerts for matches, likes, messages, views & security
15. **Edit Profile** (`/profile/edit`) — Multipart photo upload/primary/delete + full field editor
16. **Settings** (`/settings`) — Verification, preferences, alert toggles, password change, sessions & account deletion
17. **Privacy** (`/privacy`) — Field-by-field visibility toggles, discovery pause & block list
18. **Safety & Guidelines** (`/safety`) — Community charter & in-person campus meetup tips
19. **Admin Dashboard** (`/admin`) — RBAC-protected KPIs, university chart, user management, report review, photo moderation & audit logs

---

## Quick Start (Local Development)

```bash
cd campus-cupid
npm install
npm run db:setup     # Generates Prisma client, pushes SQLite schema, seeds demo data
npm run dev          # Starts Next.js + Socket.IO server at http://localhost:3000
```

### Demo Accounts (Development / Testing Only)
- **Student:** `maya@campuscupid.edu` / `CupidDemo!2026`
- **Student:** `arjun@campuscupid.edu` / `CupidDemo!2026`
- **Admin:** `admin@campuscupid.edu` / `AdminCupid!2026`

*(All demo accounts are clearly flagged `isDemo: true` in the database and demo login buttons are automatically hidden in production.)*

---

## Environment Variables

Copy `.env.example` to `.env`. Key settings:
- `DATABASE_URL` — SQLite local path or PostgreSQL connection string
- `JWT_SECRET` — Strong 48+ byte random secret (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
- `REDIS_URL` *(optional)* — Enables Redis-backed distributed rate limiting
- `MATCHING_SERVICE_URL` *(optional)* — URL for the Python FastAPI matching service (`http://localhost:8001`)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` *(optional)* — Real email delivery for verification & password resets; when omitted in dev mode, links are safely logged and displayed in UI
- `STORAGE_PROVIDER`, `CLOUDINARY_*` / `S3_*` *(optional)* — Cloud image storage configuration; defaults to validated local disk storage (`public/uploads/`)
- `PHOTO_MODERATION_REQUIRED` *(optional, default `false`)* — Set `true` to hold newly uploaded photos in `PENDING` state until approved in the Admin Dashboard

---

## Running Tests & Quality Checks

```bash
npm run typecheck    # TypeScript strict verification
npm test             # Unit tests for matching engine, bcrypt auth, 18+ gate & helpers
npm run build        # Production Next.js build
```

---

## Docker Production Deployment (PostgreSQL + Redis + FastAPI)

```bash
docker compose up --build -d
```

To run Prisma migrations:
```bash
# Local SQLite baseline migration (prisma/migrations/20261224000000_init)
npx prisma migrate deploy

# Production PostgreSQL baseline migration (prisma/migrations-postgresql/20261224000000_init)
npx prisma migrate deploy --schema=prisma/schema.postgresql.prisma
npx prisma generate --schema=prisma/schema.postgresql.prisma
```

---

## API Documentation

See [docs/API.md](docs/API.md) for full REST endpoint and Socket.IO event references.

## Important Notes
- Compatibility scores are transparent estimates of shared interests, hobbies, music, academics, and stated preferences—**never scientifically proven predictions**.
- Always rotate `JWT_SECRET` and database credentials before deploying publicly, and enable `COOKIE_SECURE=true` behind HTTPS.
