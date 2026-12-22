# Environment Variables Guide

Copy `.env.example` to `.env.local` for local development. **Never commit `.env.local` or real secrets to GitHub.**

## Required Variables

| Variable | Description | How to Generate / Obtain |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string (`?sslmode=require`) | Neon Dashboard → Connection Details (use `-pooler` host for Vercel) |
| `JWT_SECRET` | Minimum 32-character secret for signing HS256 JWTs | `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `NEXT_PUBLIC_APP_URL` | Public URL of the app (`http://localhost:3000` locally, `https://your-app.vercel.app` in prod) | Your deployment domain |

## Private Resume Storage Variables

| Variable | Description | Default |
|---|---|---|
| `STORAGE_PROVIDER` | `"local"` (dev) or `"s3"` (production S3 / Cloudflare R2 / MinIO) | `local` |
| `PRIVATE_STORAGE_DIR` | Private local folder outside `public/` | `.private_storage` |
| `S3_BUCKET` | Private bucket name (when `STORAGE_PROVIDER="s3"`) | `""` |
| `S3_REGION` | Bucket region (use `"auto"` for Cloudflare R2) | `us-east-1` |
| `S3_ENDPOINT` | Custom S3 endpoint URL (for R2/MinIO/Supabase; leave blank for AWS S3) | `""` |
| `S3_ACCESS_KEY_ID` | IAM / storage access key | `""` |
| `S3_SECRET_ACCESS_KEY` | IAM / storage secret key | `""` |
