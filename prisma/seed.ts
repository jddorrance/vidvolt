import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding VideoVolt database...");

  // ── Packages ──────────────────────────────
  const starterPkg = await prisma.package.upsert({
    where: { id: "pkg_starter" },
    update: {},
    create: {
      id: "pkg_starter",
      name: "Starter",
      pricePence: 49900,
      videosPerMonth: 2,
      maxRevisions: 2,
      slaDays: 10,
      features: ["2 videos/month", "2 revisions each", "10-day turnaround", "Client portal access"],
    },
  });

  const growthPkg = await prisma.package.upsert({
    where: { id: "pkg_growth" },
    update: {},
    create: {
      id: "pkg_growth",
      name: "Growth",
      pricePence: 99900,
      videosPerMonth: 5,
      maxRevisions: 2,
      slaDays: 7,
      features: ["5 videos/month", "2 revisions each", "7-day turnaround", "Priority support", "Client portal access"],
    },
  });

  const scalePkg = await prisma.package.upsert({
    where: { id: "pkg_scale" },
    update: {},
    create: {
      id: "pkg_scale",
      name: "Scale",
      pricePence: 179900,
      videosPerMonth: 10,
      maxRevisions: 2,
      slaDays: 5,
      features: ["10 videos/month", "2 revisions each", "5-day turnaround", "Dedicated producer", "Client portal access"],
    },
  });

  console.log("✓ Packages seeded");

  // ── Admin User ────────────────────────────
  const adminPassword = await bcrypt.hash("admin123!", 12);
  await prisma.user.upsert({
    where: { email: "admin@vidvolt.io" },
    update: {},
    create: {
      email: "admin@vidvolt.io",
      passwordHash: adminPassword,
      name: "VideoVolt Admin",
      role: Role.admin,
    },
  });

  console.log("✓ Admin user seeded (admin@vidvolt.io / admin123!)");

  // ── Demo Client ───────────────────────────
  const demoClient = await prisma.client.upsert({
    where: { slug: "acme-marketing" },
    update: {},
    create: {
      name: "Acme Marketing",
      slug: "acme-marketing",
      packageId: growthPkg.id,
      packageStartDate: new Date("2024-01-01"),
    },
  });

  const clientPassword = await bcrypt.hash("client123!", 12);
  await prisma.user.upsert({
    where: { email: "sarah@acme.com" },
    update: {},
    create: {
      email: "sarah@acme.com",
      passwordHash: clientPassword,
      name: "Sarah Chen",
      role: Role.client,
      clientId: demoClient.id,
    },
  });

  console.log("✓ Demo client seeded (sarah@acme.com / client123!)");

  // ── Demo Projects ─────────────────────────
  const adminUser = await prisma.user.findUniqueOrThrow({ where: { email: "admin@vidvolt.io" } });
  const clientUser = await prisma.user.findUniqueOrThrow({ where: { email: "sarah@acme.com" } });

  const project1 = await prisma.project.create({
    data: {
      title: "Q3 Product Launch Video",
      clientId: demoClient.id,
      status: "client_review",
      revisionsUsed: 0,
      revisionsAllowed: growthPkg.maxRevisions,
      brief: {
        videoType: "Product Launch",
        targetAudience: "SMB decision makers",
        keyMessage: "Introducing our new AI-powered dashboard",
        duration: "60-90 seconds",
        tone: "Professional, energetic",
        references: "https://example.com/ref",
        additionalNotes: "Needs to be ready for LinkedIn and YouTube",
      },
      createdById: clientUser.id,
      assignedToId: adminUser.id,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.deliverable.create({
    data: {
      projectId: project1.id,
      version: 1,
      label: "Draft 1",
      videoUrl: "https://player.vimeo.com/video/824804225",
      isCurrent: true,
      uploadedById: adminUser.id,
    },
  });

  await prisma.project.create({
    data: {
      title: "Brand Story — Company Overview",
      clientId: demoClient.id,
      status: "filming",
      revisionsUsed: 0,
      revisionsAllowed: growthPkg.maxRevisions,
      brief: {
        videoType: "Brand Story",
        targetAudience: "Enterprise prospects",
        keyMessage: "25 years of innovation, now going global",
        duration: "2-3 minutes",
        tone: "Warm, aspirational",
        references: "",
        additionalNotes: "Interview-style with CEO",
      },
      createdById: clientUser.id,
      assignedToId: adminUser.id,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.project.create({
    data: {
      title: "Social Media Ad Pack — Summer Sale",
      clientId: demoClient.id,
      status: "completed",
      revisionsUsed: 1,
      revisionsAllowed: growthPkg.maxRevisions,
      brief: {
        videoType: "Social Ad",
        targetAudience: "18-35 consumers",
        keyMessage: "Summer sale — 30% off",
        duration: "15 seconds",
        tone: "Fun, bold",
        references: "",
        additionalNotes: "Versions for Instagram Reels and TikTok",
      },
      createdById: clientUser.id,
      assignedToId: adminUser.id,
      completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    },
  });

  // ── Quota usage (current month) ───────────
  const now = new Date();
  const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
  await prisma.quotaUsage.upsert({
    where: { clientId_periodStart: { clientId: demoClient.id, periodStart } },
    update: {},
    create: {
      clientId: demoClient.id,
      periodStart,
      videosUsed: 2,
      videosAllowed: growthPkg.videosPerMonth,
    },
  });

  console.log("✓ Demo projects + quota seeded");
  console.log("\nSeed complete.");
  console.log("  Admin:  admin@vidvolt.io / admin123!");
  console.log("  Client: sarah@acme.com  / client123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
