# Testing Guide

SAKHINEX uses **Vitest** for unit, security, workflow, and API integration tests.

## Running Checks

```powershell
# TypeScript strict typecheck
npm run typecheck

# ESLint check
npm run lint

# Run all Vitest suites
npm run test

# Production build check
npm run build
```

## Test Suites

- `tests/auth.test.ts` — Password hashing, strength validation, JWT signing/tamper rejection, login bypass rejection, suspended user blocking, and blocking public `ADMIN` signup.
- `tests/eligibility.test.ts` — Branch, degree, CGPA, backlog, graduation batch, deadline, and opening status evaluation.
- `tests/security.test.ts` — CSRF origin checks, URL sanitization, rate limiting, resume magic-byte validation, private storage isolation, and IDOR checks on `/api/resumes/[id]`.
- `tests/applications.test.ts` — Duplicate prevention, server-side eligibility rejection, student withdraw boundaries, recruiter approval gate, cross-company IDOR rejection, and admin authorization.
- `tests/api.test.ts` — `/api/health`, `/api/metrics`, `/api/jobs`, and `/api/contact`.
