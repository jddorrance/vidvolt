import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentPeriodStart } from "@/lib/utils";
import { StatCard } from "@/components/dashboard/stat-card";
import { ProjectCard } from "@/components/projects/project-card";
import { PageHeader } from "@/components/layout/page-header";
import { Users, FolderKanban, Eye, CheckCircle } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin Dashboard" };

export default async function AdminDashboardPage() {
  const session = await auth();
  if (!session || session.user.role !== "admin") redirect("/login");

  const periodStart = getCurrentPeriodStart();

  const [totalClients, activeProjects, pendingReview, completedThisMonth, recentProjects] = await Promise.all([
    prisma.client.count({ where: { isActive: true } }),
    prisma.project.count({ where: { status: { notIn: ["completed", "cancelled"] } } }),
    prisma.project.count({ where: { status: "client_review" } }),
    prisma.project.count({ where: { status: "completed", completedAt: { gte: periodStart } } }),
    prisma.project.findMany({
      where: { status: { notIn: ["cancelled"] } },
      take: 10,
      orderBy: { updatedAt: "desc" },
      include: {
        client: { select: { id: true, name: true, slug: true } },
        deliverables: {
          where: { isCurrent: true },
          select: { id: true, videoUrl: true, label: true, isCurrent: true },
        },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description={`Overview for ${new Date().toLocaleString("en-GB", { month: "long", year: "numeric" })}`}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active clients" value={totalClients} icon={Users} />
        <StatCard
          label="Active projects"
          value={activeProjects}
          icon={FolderKanban}
          iconColor="text-amber-600"
          iconBg="bg-amber-50"
        />
        <StatCard
          label="Awaiting review"
          value={pendingReview}
          icon={Eye}
          iconColor="text-violet-600"
          iconBg="bg-violet-50"
          trend={pendingReview > 0 ? "Client action required" : "All clear"}
        />
        <StatCard
          label="Completed this month"
          value={completedThisMonth}
          icon={CheckCircle}
          iconColor="text-green-600"
          iconBg="bg-green-50"
        />
      </div>

      <div>
        <h2 className="text-sm font-semibold text-gray-900 mb-4">Recent activity</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recentProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              role="admin"
              href={`/admin/projects/${project.id}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
