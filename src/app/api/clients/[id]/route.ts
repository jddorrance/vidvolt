import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCurrentPeriodStart } from "@/lib/utils";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const periodStart = getCurrentPeriodStart();

  const [client, quota, projectStats] = await Promise.all([
    prisma.client.findUnique({
      where: { id: params.id },
      include: {
        package: true,
        users: { select: { id: true, name: true, email: true, isActive: true, createdAt: true } },
      },
    }),
    prisma.quotaUsage.findUnique({
      where: { clientId_periodStart: { clientId: params.id, periodStart } },
    }),
    prisma.project.groupBy({
      by: ["status"],
      where: { clientId: params.id },
      _count: true,
    }),
  ]);

  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  return NextResponse.json({ client, quota, projectStats });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const allowed = ["name", "packageId", "isActive"];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) data[key] = body[key];
  }

  const client = await prisma.client.update({
    where: { id: params.id },
    data,
    include: { package: true },
  });

  return NextResponse.json(client);
}
