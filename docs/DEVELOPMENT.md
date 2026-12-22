# Development Guide

## Project Structure

```text
├── app/
│   ├── api/                 # Next.js Route Handlers (Auth, Jobs, Applications, Resumes, Admin)
│   ├── dashboard/           # Role-specific dashboards (student, recruiter, coordinator, admin)
│   ├── jobs/                # Public job explorer and [id] details
│   ├── internships/         # Public internship listings
│   ├── companies/           # Registered & verified companies directory
│   ├── about/, careers/, contact/, faq/, privacy/, terms/
│   └── login/, register/, verify-email/
├── components/              # Shared UI system, header/footer, dashboard shell, modals
├── lib/                     # Auth, Prisma client, storage, rate limiting, security, eligibility
├── prisma/                  # schema.prisma & migrations
├── scripts/seed.mjs         # Idempotent bootstrap script (skills, settings, initial admin)
├── tests/                   # Vitest unit, security, workflow, and API integration tests
└── .github/workflows/       # CI & CD pipelines
```

## Common Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js local development server |
| `npm run typecheck` | Run TypeScript compiler checks (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the codebase |
| `npm run test` | Execute all Vitest tests |
| `npm run build` | Generate Prisma Client and compile production bundle |
| `npm run db:generate` | Regenerate Prisma Client after schema edits |
| `npm run db:migrate` | Create and apply a local Prisma migration |
| `npm run db:seed` | Seed default skills, settings, and bootstrap admin |
