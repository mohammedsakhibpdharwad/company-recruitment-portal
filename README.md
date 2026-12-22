# SAKHINEX — Full-Stack Recruitment & Career Platform

**Tagline:** *Your Career. Your Next.*

SAKHINEX is a production-oriented recruitment and campus placement management platform built with **Next.js 15 (App Router)**, **React 18**, **TypeScript**, **Tailwind CSS v4**, **Prisma ORM**, and **PostgreSQL (Neon)**.

---

## Key Capabilities

- **Public Career Portal:** Homepage, About, Careers, Job Explorer (`/jobs`), Job Details (`/jobs/[id]`), Internships (`/internships`), Companies Directory (`/companies`), Contact Form, FAQ, Privacy Policy, and Terms.
- **Student Dashboard (`/dashboard/student`):** Academic profile, skills, technical interests, projects, certifications, experience, **private resume vault** (PDF/DOC/DOCX up to 5 MB stored outside `public/`), saved jobs, server-validated eligibility engine, 7-stage application progress tracking, interview schedules, and notifications.
- **Recruiter Dashboard (`/dashboard/recruiter`):** Organization profile, recruiter approval gating, job and internship CRUD, organization-scoped applicant search/filtering, authorized private resume downloads, public candidate feedback, private internal recruitment notes, and interview scheduling.
- **University Placement Coordinator Dashboard (`/dashboard/coordinator`):** University profile management, verified student directory, approved hiring drives, eligible opportunities, application monitoring, and department placement reports.
- **Administrator Console (`/dashboard/admin`):** Platform analytics, recruiter & coordinator approval workflows, company verification, user activation/suspension, job moderation & reported-job resolution, hiring drive approvals, platform settings, and security audit logs.

---

## Documentation Index

- [Installation Guide](docs/INSTALLATION.md)
- [Development Guide](docs/DEVELOPMENT.md)
- [Database Setup Guide (Neon PostgreSQL)](docs/DATABASE_SETUP.md)
- [Environment Variables Guide](docs/ENVIRONMENT_VARIABLES.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Authentication Documentation](docs/AUTHENTICATION.md)
- [Role Permissions Matrix](docs/PERMISSIONS.md)
- [Deployment Guide (GitHub & Vercel)](docs/DEPLOYMENT.md)
- [Security Checklist](docs/SECURITY_CHECKLIST.md)
- [Testing Guide](docs/TESTING.md)

---

## Quick Start (Windows PowerShell)

```powershell
# 1. Install dependencies
npm ci

# 2. Copy environment template (never commit .env.local)
Copy-Item .env.example .env.local

# 3. Configure DATABASE_URL and JWT_SECRET inside .env.local

# 4. Generate Prisma client & apply schema to Neon PostgreSQL
npx prisma generate
npx prisma migrate deploy

# 5. Bootstrap skills, platform settings, and initial admin account
npm run db:seed

# 6. Run checks & start development server
npm run typecheck
npm run lint
npm run test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Demo Accounts (Local Seed Data)

After running `node scripts/seed.mjs` and `node scripts/seed-demo.mjs`, you can log in with these local demo accounts:

| Role | Email | Password |

| **Admin** | `admin@sakhinex.com` | `Sakhinex#24ca684fee1f9A` |
| **Recruiter** | `recruiter@nexacloud.com` | `Sakhinex#24ca684fee1f9A` |
| **Coordinator** | `coordinator@sakhinex.com` | `Sakhinex#24ca684fee1f9A` |
| **Student** | `student@sakhinex.com` | `Sakhinex#24ca684fee1f9A` |