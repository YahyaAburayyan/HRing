require("dotenv").config();

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const SALT_ROUNDS = 10;

  // ── Users ──────────────────────────────────────────────────────────────────

  const adminPassword = await bcrypt.hash("password123", SALT_ROUNDS);
  const admin = await prisma.user.upsert({
    where: { email: "admin@hring.com" },
    update: {},
    create: {
      email: "admin@hring.com",
      passwordHash: adminPassword,
      firstName: "Admin",
      lastName: "User",
      role: "ADMIN",
    },
  });
  console.log(`Seeded admin: ${admin.email}`);

  const recruiterPassword = await bcrypt.hash("password123", SALT_ROUNDS);
  const recruiter = await prisma.user.upsert({
    where: { email: "recruiter@hring.com" },
    update: {},
    create: {
      email: "recruiter@hring.com",
      passwordHash: recruiterPassword,
      firstName: "Recruiter",
      lastName: "User",
      role: "RECRUITER",
    },
  });
  console.log(`Seeded recruiter: ${recruiter.email}`);

  // ── Sample Job Opening ─────────────────────────────────────────────────────

  const job = await prisma.jobOpening.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      title: "Senior Software Engineer",
      description:
        "We are looking for a Senior Software Engineer to join our team. " +
        "You will design, build, and maintain scalable backend services.",
      requiredSkills: ["Node.js", "PostgreSQL", "Docker", "REST APIs", "TypeScript"],
      status: "ACTIVE",
      createdById: recruiter.id,
    },
  });
  console.log(`Seeded job opening: ${job.title} (${job.id})`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
