import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ companies: [], count: 0 });
  }

  try {
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.trim();
    const verifiedOnly = url.searchParams.get("verified") === "true";

    const companies = await prisma.company.findMany({
      where: {
        ...(verifiedOnly ? { verificationStatus: "VERIFIED" } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { industry: { contains: search, mode: "insensitive" } }
              ]
            }
          : {})
      },
      include: {
        _count: {
          select: {
            jobs: { where: { status: "OPEN" } }
          }
        }
      },
      orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
      take: 50
    });

    return NextResponse.json({
      companies: companies.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        industry: c.industry,
        website: c.website,
        headquarters: c.headquarters,
        companySize: c.companySize,
        description: c.description,
        verificationStatus: c.verificationStatus,
        verifiedAt: c.verifiedAt?.toISOString() ?? null,
        openJobsCount: c._count.jobs
      })),
      count: companies.length
    });
  } catch {
    return NextResponse.json({ companies: [], count: 0 });
  }
}
