import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

const DEFAULT_SKILLS = [
  { name: "TypeScript", category: "Programming" },
  { name: "JavaScript", category: "Programming" },
  { name: "Python", category: "Programming" },
  { name: "Java", category: "Programming" },
  { name: "C++", category: "Programming" },
  { name: "React", category: "Frontend" },
  { name: "Next.js", category: "Frontend" },
  { name: "Tailwind CSS", category: "Frontend" },
  { name: "Node.js", category: "Backend" },
  { name: "PostgreSQL", category: "Database" },
  { name: "Prisma", category: "Database" },
  { name: "Docker", category: "DevOps" },
  { name: "Kubernetes", category: "DevOps" },
  { name: "AWS", category: "Cloud" },
  { name: "Cybersecurity", category: "Security" },
  { name: "Data Structures & Algorithms", category: "Core CS" },
  { name: "System Design", category: "Architecture" },
  { name: "Machine Learning", category: "AI & Data" }
];

const DEFAULT_SETTINGS = [
  {
    key: "platform_name",
    value: "SAKHINEX",
    description: "Public platform brand name"
  },
  {
    key: "platform_tagline",
    value: "Your Career. Your Next.",
    description: "Platform tagline"
  },
  {
    key: "require_recruiter_approval",
    value: "true",
    description: "Require admin approval before recruiters can publish jobs"
  },
  {
    key: "require_company_verification",
    value: "false",
    description: "Require company verification badge before job visibility"
  },
  {
    key: "max_resume_size_mb",
    value: "5",
    description: "Maximum allowed resume file size in MB"
  },
  {
    key: "maintenance_mode",
    value: "false",
    description: "Temporarily pause new job applications"
  }
];

async function main() {
  console.log("Starting SAKHINEX PostgreSQL bootstrap...");

  for (const skill of DEFAULT_SKILLS) {
    await prisma.skill.upsert({
      where: { name: skill.name },
      update: { category: skill.category },
      create: skill
    });
  }
  console.log(`Seeded ${DEFAULT_SKILLS.length} canonical skills.`);

  for (const setting of DEFAULT_SETTINGS) {
    await prisma.platformSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting
    });
  }
  console.log(`Seeded ${DEFAULT_SETTINGS.length} platform settings.`);

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@sakhinex.com").trim().toLowerCase();
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existingAdmin) {
    const rawPassword =
      process.env.SEED_ADMIN_PASSWORD?.trim() ||
      `Sakhinex#${crypto.randomBytes(6).toString("hex")}9A`;
    const passwordHash = await bcrypt.hash(rawPassword, 12);

    await prisma.user.create({
      data: {
        name: "SAKHINEX Platform Administrator",
        email: adminEmail,
        password: passwordHash,
        role: "ADMIN",
        isActive: true,
        emailVerified: true
      }
    });

    console.log(`Created initial ADMIN account: ${adminEmail}`);
    if (!process.env.SEED_ADMIN_PASSWORD) {
      console.log(`Generated one-time bootstrap password: ${rawPassword}`);
      console.log("Store this password securely and rotate it after first login.");
    }
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  console.log("SAKHINEX bootstrap complete.");
}

main()
  .catch((err) => {
    console.error("Bootstrap error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
