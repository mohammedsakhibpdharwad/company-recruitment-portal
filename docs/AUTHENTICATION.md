# Authentication Documentation

## How Authentication Works in SAKHINEX

1. **Password Storage:** Passwords must be at least 8 characters and include uppercase, lowercase, and numeric characters (`validatePasswordStrength`). They are hashed using `bcryptjs` with a cost factor of 12.
2. **JWT Sessions:** Upon login or registration, SAKHINEX signs an HS256 JWT (`issuer: "sakhinex"`, `audience: "sakhinex-platform"`, 7-day expiry) using `JWT_SECRET`.
3. **HttpOnly Cookies:** Tokens are stored in the `sakhinex_token` cookie with:
   - `httpOnly: true` (inaccessible to client JavaScript)
   - `sameSite: "lax"` (CSRF mitigation)
   - `secure: true` in production (HTTPS-only)
4. **Live Database Verification:** Protected endpoints use `getAuthenticatedUser(request)`, which verifies the JWT signature and reloads the user's `isActive` flag and current profile/approval status from PostgreSQL.
5. **Public Registration Boundaries:** `/api/auth/register` only accepts `STUDENT`, `RECRUITER`, or `COORDINATOR`. `ADMIN` accounts cannot be created through public APIs.
6. **Rate Limiting:** Login (`POST /api/auth/login`), registration (`POST /api/auth/register`), and password changes (`POST /api/auth/password`) enforce sliding-window rate limits.
