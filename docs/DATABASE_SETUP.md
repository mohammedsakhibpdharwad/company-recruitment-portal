# Database Setup Guide (Neon PostgreSQL)

SAKHINEX uses **PostgreSQL** with **Prisma ORM**.

## 1. Create a Neon Database

1. Sign in at [https://console.neon.tech/](https://console.neon.tech/).
2. Click **Create Project**, name it `sakhinex`, and select a region near your users.
3. Copy the **Pooled connection string** (contains `-pooler` and `?sslmode=require`).

## 2. Configure `.env.local`

Paste your connection string into `.env.local`:

```ini
DATABASE_URL="postgresql://USER:PASSWORD@ep-your-project-pooler.region.aws.neon.tech/neondb?sslmode=require"
```

## 3. Generate Prisma Client & Apply Schema

For initial setup on a fresh Neon database:

```powershell
npx prisma generate
npx prisma db push
```

For production environments using tracked migrations:

```powershell
npx prisma migrate deploy
```

> **Safety Rule:** Never run `prisma migrate reset` or `prisma db push --force-reset` against a production database.

## 4. Bootstrap Initial Data

Run the seed script once to populate canonical skills, platform settings, and the initial admin account:

```powershell
$env:SEED_ADMIN_EMAIL="admin@yourdomain.com"
$env:SEED_ADMIN_PASSWORD="YourStrongAdminPassword123"
npm run db:seed
```

If `SEED_ADMIN_PASSWORD` is omitted, `scripts/seed.mjs` generates a strong random password and prints it once to your terminal.
