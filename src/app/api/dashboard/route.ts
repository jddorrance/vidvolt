import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCurrentPeriodStart } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.user.role === "admin") {
    // Admin dashboard stats
    const [totalClients, activeProjects, pendingReview, completedThisMonth, recentProjects] = await Promise.all([
      prisma.client.count({ where: { isActive: true } }),
      prisma.project.count({
        where: { status: { notIn: ["completed", "cancelled"] } },
      }),
      prisma.project.count({ where: { status: "client_review" } }),
      prisma.project.count({
        where: {
          status: "completed",
          completedAt: { gte: getCurrentPeriodStart() },
        },
      }),
      prisma.project.findMany({
        take: 10,
        orderBy: { updatedAt: "desc" },
        where: { status: { notIn: ["cancelled"] } },
        include: {
          client: { select: { id: true, name: true, slug: true } },
          deliverables: { where: { isCurrent: true }, select: { id: true, videoUrl: true, label: true, isCurrent: true } },
        },
      }),
    ]);

    return NextResponse.json({
      totalClients,
      activeProjects,
      pendingReview,
      completedThisMonth,
      recentProjects,
    });
  }

  // Client dashboard
  if (!session.user.clientId) {
    return NextResponse.json({ error: "No client associated" }, { status: 400 });
  }

  const periodStart = getCurrentPeriodStart();

  const [client, quota, stats, recentProjects] = await Promise.all([
    prisma.client.findUnique({
      where: { id: session.user.clientId },
      include: { package: true },
    }),
    prisma.quotaUsage.findUnique({
      where: { clientId_periodStart: { clientId: session.user.clientId, periodStart } },
    }),
    prisma.project.groupBy({
      by: ["status"],
      where: { clientId: session.user.clientId },
      _count: true,
    }),
    prisma.project.findMany({
      where: { clientId: session.user.clientId, status: { notIn: ["cancelled"] } },
      take: 5,
      orderBy: { updatedAt: "desc" },
      include: {
        client: { select: { id: true, name: true, slug: true } },
        deliverables: { where: { isCurrent: true }, select: { id: true, videoUrl: true, label: true, isCurrent: true } },
      },
    }),
  ]);

  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  const activeStatuses = ["submitted", "brief_review", "filming", "editing", "internal_review", "client_review", "revisions"];
  const activeProjects = stats.filter((s) => activeStatuses.includes(s.status)).reduce((sum, s) => sum + s._count, 0);
  const inReview = stats.find((s) => s.status === "client_review")?._count ?? 0;
  const completedThisMonth = stats.find((s) => s.status === "completed")?._count ?? 0;

  return NextResponse.json({
    client,
    quota: {
      used: quota?.videosUsed ?? 0,
      allowed: quota?.videosAllowed ?? client.package.videosPerMonth,
      periodStart: quota?.periodStart ?? periodStart,
    },
    stats: { activeProjects, inReview, completedThisMonth },
    recentProjects,
  });
}
