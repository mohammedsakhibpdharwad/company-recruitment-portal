import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);

  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }

  let profile: unknown = null;
  let unreadNotifications = 0;

  try {
    unreadNotifications = await prisma.notification.count({
      where: { userId: user.id, isRead: false }
    });

    if (user.role === "STUDENT") {
      profile = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
        include: {
          resumes: { orderBy: { createdAt: "desc" } }
        }
      });
    } else if (user.role === "RECRUITER") {
      profile = await prisma.recruiterProfile.findUnique({
        where: { userId: user.id },
        include: { company: true }
      });
    } else if (user.role === "COORDINATOR") {
      profile = await prisma.coordinatorProfile.findUnique({
        where: { userId: user.id },
        include: { university: true }
      });
    }
  } catch {
    // keep null profile if lookup fails
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      ...user,
      unreadNotifications,
      profile
    }
  });
}
