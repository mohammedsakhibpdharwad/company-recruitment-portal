# Security Checklist

- [x] Passwords hashed with `bcryptjs` (salt rounds: 12) and strength-validated
- [x] No hardcoded fallback `JWT_SECRET` in production; HS256 with issuer/audience checks
- [x] HttpOnly, SameSite=Lax, Secure (prod) session cookies
- [x] Zero demo password bypasses in `/api/auth/login`
- [x] Public registration blocked from creating `ADMIN` accounts
- [x] Server-side role & organization ownership checks on every protected API route (IDOR protection)
- [x] Zod input validation on all API request bodies
- [x] Parameterized Prisma ORM queries (SQL injection prevention)
- [x] Sliding-window rate limiting on login, registration, password change, contact, and resume upload
- [x] Same-origin CSRF verification on state-changing routes
- [x] Security headers (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`)
- [x] Private resume storage outside `public/` with magic-byte validation, 5 MB limit, and authorized-only streaming
- [x] `internalNotes` stripped from student/coordinator responses
- [x] Audit logging (`AuditLog`) for authentication, approvals, resume access, and moderation actions
