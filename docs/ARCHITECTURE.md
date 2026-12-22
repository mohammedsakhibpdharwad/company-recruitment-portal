# SAKHINEX System Architecture

SAKHINEX is built as a full-stack Next.js 15 App Router application backed by PostgreSQL (Neon) and Prisma ORM.

```mermaid
flowchart TD
    Clients["Web Clients (Public, Student, Recruiter, Coordinator, Admin)"] --> Edge["Vercel Edge & Security Headers"]
    Edge --> AppRouter["Next.js 15 App Router Pages & API Routes"]
    AppRouter --> Security["Auth (JWT HttpOnly), Rate Limit, CSRF & Zod Validation"]
    Security --> Prisma["Prisma ORM"]
    Prisma --> Postgres[("Neon PostgreSQL")]
    Security --> Storage["Private Resume Storage (S3 / Local Private Dir)"]
    AppRouter --> Telemetry["/api/health & /api/metrics"]
```

## Core Domain Models (`prisma/schema.prisma`)

- `User`, `StudentProfile`, `RecruiterProfile`, `CoordinatorProfile`
- `Company`, `University`, `HiringDrive`
- `JobPosting`, `JobApplication`, `Interview`, `SavedJob`
- `Resume`, `Skill`, `StudentSkill`
- `Notification`, `JobReport`, `AuditLog`, `PlatformSetting`, `ContactInquiry`
