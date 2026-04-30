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
      firstName: "Sarah",
      lastName: "Chen",
      role: "RECRUITER",
    },
  });
  console.log(`Seeded recruiter: ${recruiter.email}`);

  // ── Job Openings ───────────────────────────────────────────────────────────

  const job1 = await prisma.jobOpening.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      title: "Senior Frontend Engineer",
      description:
        "Lead the development of our core React application. You will architect scalable UI systems, " +
        "mentor junior developers, establish frontend best practices, and collaborate closely with " +
        "product and design teams to ship high-quality features.",
      requiredSkills: ["React", "TypeScript", "Tailwind CSS", "Next.js", "Redux"],
      status: "ACTIVE",
      createdById: recruiter.id,
    },
  });
  console.log(`Seeded job: ${job1.title}`);

  const job2 = await prisma.jobOpening.upsert({
    where: { id: "00000000-0000-0000-0000-000000000002" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000002",
      title: "Backend Lead Engineer",
      description:
        "Own and evolve our Node.js microservices platform. Responsibilities include designing REST " +
        "and GraphQL APIs, managing PostgreSQL schemas, improving observability, and driving " +
        "architectural decisions for a high-availability system serving 500k+ users.",
      requiredSkills: ["Node.js", "PostgreSQL", "Redis", "Docker", "Kubernetes", "REST APIs"],
      status: "ACTIVE",
      createdById: recruiter.id,
    },
  });
  console.log(`Seeded job: ${job2.title}`);

  const job3 = await prisma.jobOpening.upsert({
    where: { id: "00000000-0000-0000-0000-000000000003" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000003",
      title: "Product Designer",
      description:
        "Shape the visual and interaction language of our platform. You will own end-to-end design " +
        "for key product areas — from discovery and wireframing through to polished, production-ready " +
        "Figma specs — and partner closely with engineering to ensure pixel-perfect implementation.",
      requiredSkills: ["Figma", "Design Systems", "UX Research", "Prototyping", "Accessibility"],
      status: "DRAFT",
      createdById: recruiter.id,
    },
  });
  console.log(`Seeded job: ${job3.title}`);

  const job4 = await prisma.jobOpening.upsert({
    where: { id: "00000000-0000-0000-0000-000000000004" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000004",
      title: "Data Scientist",
      description:
        "Build and iterate on machine learning models that power our AI interviewing features. " +
        "You will work with large candidate datasets, design evaluation metrics, and collaborate " +
        "with the backend team to deploy models via FastAPI.",
      requiredSkills: ["Python", "PyTorch", "scikit-learn", "SQL", "FastAPI"],
      status: "CLOSED",
      createdById: recruiter.id,
    },
  });
  console.log(`Seeded job: ${job4.title}`);

  // ── Interview Configs (for active jobs) ────────────────────────────────────

  const config1 = await prisma.interviewConfig.upsert({
    where: { jobOpeningId: job1.id },
    update: {},
    create: {
      jobOpeningId: job1.id,
      deadline: new Date("2025-06-30"),
      timeLimitMinutes: 45,
      instructions:
        "Please ensure your webcam is on and you are in a quiet environment. " +
        "You will not be able to pause once the interview has started. " +
        "Answer each question as clearly and concisely as possible.",
    },
  });
  console.log(`Seeded config for: ${job1.title}`);

  const config2 = await prisma.interviewConfig.upsert({
    where: { jobOpeningId: job2.id },
    update: {},
    create: {
      jobOpeningId: job2.id,
      deadline: new Date("2025-07-15"),
      timeLimitMinutes: 60,
      instructions:
        "This interview focuses on system design and backend fundamentals. " +
        "Take your time to structure your answers. Code examples are welcome but not required.",
    },
  });
  console.log(`Seeded config for: ${job2.title}`);

  // ── Sample Interviews ──────────────────────────────────────────────────────

  const interview1 = await prisma.interview.upsert({
    where: { token: "demo-token-alice-001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0001-000000000001",
      jobOpeningId: job1.id,
      candidateEmail: "alice.johnson@example.com",
      candidateFirstName: "Alice",
      candidateLastName: "Johnson",
      token: "demo-token-alice-001",
      status: "NOT_STARTED",
    },
  });
  console.log(`Seeded interview for: ${interview1.candidateFirstName} ${interview1.candidateLastName}`);

  const interview2 = await prisma.interview.upsert({
    where: { token: "demo-token-bob-001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0001-000000000002",
      jobOpeningId: job1.id,
      candidateEmail: "bob.smith@example.com",
      candidateFirstName: "Bob",
      candidateLastName: "Smith",
      token: "demo-token-bob-001",
      status: "EVALUATED",
      submittedAt: new Date("2025-04-20T14:30:00Z"),
    },
  });
  console.log(`Seeded interview for: ${interview2.candidateFirstName} ${interview2.candidateLastName}`);

  // ── Sample Evaluation (for Bob's completed interview) ──────────────────────

  await prisma.evaluation.upsert({
    where: { interviewId: interview2.id },
    update: {},
    create: {
      interviewId: interview2.id,
      technicalScore: 8.5,
      communicationScore: 7.5,
      softSkillsScore: 9.0,
      overallScore: 8.35,
      summary:
        "Bob demonstrated strong React fundamentals and clear communication throughout the interview. " +
        "He provided well-structured answers with relevant real-world examples. " +
        "Particularly impressive was his depth on state management patterns and CSS architecture.",
      strengths: JSON.stringify([
        "Deep understanding of React hooks and component lifecycle",
        "Excellent communication of complex technical concepts",
        "Strong ownership mindset — cited measurable impact in past projects",
      ]),
      weaknesses: JSON.stringify([
        "Could explore more modern CSS-in-JS alternatives",
        "Consider discussing trade-offs when proposing architectural decisions",
      ]),
    },
  });
  console.log(`Seeded evaluation for: ${interview2.candidateFirstName} ${interview2.candidateLastName}`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
