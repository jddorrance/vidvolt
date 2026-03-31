import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createProjectSchema } from "@/lib/validations";
import { getCurrentPeriodStart } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const clientId = searchParams.get("clientId");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");

  const where: Record<string, unknown> = {};

  // Clients only see their own projects
  if (session.user.role === "client") {
    if (!session.user.clientId) return NextResponse.json({ error: "No client" }, { status: 400 });
    where.clientId = session.user.clientId;
  } else if (clientId) {
    where.clientId = clientId;
  }

  if (status) where.status = status;

  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { updatedAt: "desc" },
      include: {
        client: { select: { id: true, name: true, slug: true } },
        deliverables: {
          where: { isCurrent: true },
          select: { id: true, videoUrl: true, label: true, isCurrent: true },
        },
        assignedTo: { select: { id: true, name: true } },
      },
    }),
    prisma.project.count({ where }),
  ]);

  return NextResponse.json({ projects, total, page, limit });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "client") {
    return NextResponse.json({ error: "Only clients can submit video requests" }, { status: 403 });
  }
  if (!session.user.clientId) {
    return NextResponse.json({ error: "No client associated" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });
  }

  // Check quota
  const periodStart = getCurrentPeriodStart();
  const [client, quotaUsage] = await Promise.all([
    prisma.client.findUnique({
      where: { id: session.user.clientId },
      include: { package: true },
    }),
    prisma.quotaUsage.findUnique({
      where: { clientId_periodStart: { clientId: session.user.clientId, periodStart } },
    }),
  ]);

  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  const currentUsage = quotaUsage?.videosUsed ?? 0;
  const limit = quotaUsage?.videosAllowed ?? client.package.videosPerMonth;

  if (currentUsage >= limit) {
    return NextResponse.json(
      { error: "Monthly video quota reached. Contact VideoVolt to upgrade your plan." },
      { status: 422 }
    );
  }

  const { title, brief } = parsed.data;

  const [project] = await prisma.$transaction([
    prisma.project.create({
      data: {
        title,
        brief,
        clientId: session.user.clientId,
        revisionsAllowed: client.package.maxRevisions,
        createdById: session.user.id,
      },
    }),
    prisma.quotaUsage.upsert({
      where: { clientId_periodStart: { clientId: session.user.clientId, periodStart } },
      update: { videosUsed: { increment: 1 } },
      create: {
        clientId: session.user.clientId,
        periodStart,
        videosUsed: 1,
        videosAllowed: client.package.videosPerMonth,
      },
    }),
  ]);

  return NextResponse.json(project, { status: 201 });
}
