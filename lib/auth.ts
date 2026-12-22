import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { getJwtSecret } from "./env";
import { prisma } from "./db";
import { SessionUser, UserRole } from "./types";

export const COOKIE_NAME = "sakhinex_token";
const TOKEN_ISSUER = "sakhinex";
const TOKEN_AUDIENCE = "sakhinex-platform";

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!password || !hash) return false;
  return bcrypt.compare(password, hash);
}

export function validatePasswordStrength(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: "Password must be at least 8 characters long" };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: "Password must contain at least one uppercase letter" };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: "Password must contain at least one lowercase letter" };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: "Password must contain at least one number" };
  }
  return { valid: true };
}

export function signToken(user: SessionUser): string {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      studentProfileId: user.studentProfileId,
      recruiterProfileId: user.recruiterProfileId,
      coordinatorProfileId: user.coordinatorProfileId,
      companyId: user.companyId,
      companyName: user.companyName,
      universityId: user.universityId,
      universityName: user.universityName,
      approvalStatus: user.approvalStatus
    },
    getJwtSecret(),
    {
      algorithm: "HS256",
      expiresIn: "7d",
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE
    }
  );
}

export function verifyToken(token: string): SessionUser | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE
    }) as SessionUser;
    if (!decoded || !decoded.id || !decoded.role) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return verifyToken(token);
  } catch {
    return null;
  }
}

export function getSessionFromRequest(req: Request): SessionUser | null {
  try {
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      const user = verifyToken(token);
      if (user) return user;
    }

    const cookieHeader = req.headers.get("cookie");
    if (cookieHeader) {
      const match = cookieHeader.match(new RegExp(`(^|;\\s*)${COOKIE_NAME}=([^;]*)`));
      if (match && match[2]) {
        return verifyToken(decodeURIComponent(match[2]));
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Verifies the JWT AND reloads the current user & role profile from PostgreSQL
 * so deactivated accounts, role changes, or approval status updates take effect immediately.
 */
export async function getAuthenticatedUser(req: Request): Promise<SessionUser | null> {
  const tokenUser = getSessionFromRequest(req);
  if (!tokenUser) return null;

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: tokenUser.id },
      include: {
        studentProfile: {
          select: { id: true, universityId: true, universityName: true }
        },
        recruiterProfile: {
          include: {
            company: { select: { id: true, name: true } }
          }
        },
        coordinatorProfile: {
          include: {
            university: { select: { id: true, name: true } }
          }
        }
      }
    });

    if (!dbUser || !dbUser.isActive) {
      return null;
    }

    return {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
      emailVerified: dbUser.emailVerified,
      studentProfileId: dbUser.studentProfile?.id,
      recruiterProfileId: dbUser.recruiterProfile?.id,
      coordinatorProfileId: dbUser.coordinatorProfile?.id,
      companyId: dbUser.recruiterProfile?.companyId,
      companyName: dbUser.recruiterProfile?.company?.name,
      universityId: dbUser.coordinatorProfile?.universityId ?? dbUser.studentProfile?.universityId ?? undefined,
      universityName:
        dbUser.coordinatorProfile?.university?.name ?? dbUser.studentProfile?.universityName ?? undefined,
      approvalStatus:
        dbUser.recruiterProfile?.approvalStatus ?? dbUser.coordinatorProfile?.approvalStatus ?? undefined
    };
  } catch {
    return null;
  }
}

export function hasRole(user: SessionUser | null, allowed: UserRole[]): boolean {
  return Boolean(user && allowed.includes(user.role));
}

export const AUTH_COOKIE_OPTIONS = {
  name: COOKIE_NAME,
  options: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7 // 7 days
  }
};
