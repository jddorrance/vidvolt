import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createClientSchema } from "@/lib/validations";
import bcrypt from "bcryptjs";

export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const clients = await prisma.client.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      package: { select: { id: true, name: true, videosPerMonth: true } },
      _count: { select: { users: true, projects: true } },
    },
  });

  return NextResponse.json(clients);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createClientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });
  }

  const { name, slug, packageId, adminEmail, adminName, adminPassword } = parsed.data;

  // Check slug and email uniqueness
  const [slugExists, emailExists] = await Promise.all([
    prisma.client.findUnique({ where: { slug } }),
    prisma.user.findUnique({ where: { email: adminEmail.toLowerCase() } }),
  ]);

  if (slugExists) return NextResponse.json({ error: "Slug already taken" }, { status: 422 });
  if (emailExists) return NextResponse.json({ error: "Email already registered" }, { status: 422 });

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const client = await prisma.client.create({
    data: {
      name,
      slug,
      packageId,
      users: {
        create: {
          email: adminEmail.toLowerCase(),
          passwordHash,
          name: adminName,
          role: "client",
        },
      },
    },
    include: { package: true, users: { select: { id: true, email: true, name: true } } },
  });

  return NextResponse.json(client, { status: 201 });
}
