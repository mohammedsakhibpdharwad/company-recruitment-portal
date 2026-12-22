# Deployment Guide (GitHub & Vercel)

## 1. Pre-Deployment Checklist

1. Ensure `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` all pass locally.
2. Confirm `.env.local` and `.private_storage/` are excluded by `.gitignore`.
3. Confirm your Neon PostgreSQL database is created and schema pushed.

## 2. Configure Vercel Project

1. Sign in to [vercel.com](https://vercel.com) and click **Add New... → Project**.
2. Import your GitHub repository (keep it **Private** if you do not want your source code public).
3. Set Framework Preset to **Next.js**.
4. Add Production Environment Variables in Vercel Project Settings:
   - `DATABASE_URL` — Neon pooled connection string (`?sslmode=require`)
   - `JWT_SECRET` — 64-character random hex secret
   - `NEXT_PUBLIC_APP_URL` — `https://<your-vercel-domain>`
   - `STORAGE_PROVIDER` — `s3` (recommended for production serverless resume uploads)
   - `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
5. Click **Deploy**.

## 3. Safe Production Database Migrations

Before routing live traffic to a new schema version:

```powershell
# Run safely against production using your production DATABASE_URL
npx prisma migrate deploy
```

Never run `prisma db push --force-reset` or `prisma migrate reset` on production.

## 4. Post-Deployment Verification

1. Open `https://<your-domain>/api/health` and verify `"status": "healthy"` and `"database": { "connected": true }`.
2. Verify registration, login, job browsing, and private resume upload/download end-to-end.
