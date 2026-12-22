# Installation Guide

Follow these steps to install and run **SAKHINEX** on your machine.

## 1. Prerequisites

- **Node.js:** v20.x or v22+ (LTS recommended)
- **npm:** v10+ (bundled with Node.js)
- **Git:** 2.40+
- **PostgreSQL Database:** A free serverless database on [Neon](https://neon.tech) or a local PostgreSQL 15+ instance.

## 2. Clone & Install Dependencies

```powershell
git clone <your-repository-url>
Set-Location company-recruitment-portal
npm ci
```

## 3. Create Local Environment File

Copy `.env.example` to `.env.local`:

```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` in your editor and fill in `DATABASE_URL` and `JWT_SECRET` (see [Environment Variables Guide](ENVIRONMENT_VARIABLES.md)).

## 4. Initialize Prisma & Database

```powershell
npx prisma generate
npx prisma db push
npm run db:seed
```

## 5. Verify & Start

```powershell
npm run typecheck
npm run lint
npm run test
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).
