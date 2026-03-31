import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentPeriodStart } from "@/lib/utils";
import { QuotaWidget } from "@/components/dashboard/quota-widget";
import { StatCard } from "@/components/dashboard/stat-card";
import { ProjectCard } from "@/components/projects/project-card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { FolderKanban, Eye, CheckCircle, Plus } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard" };

export default async function ClientDashboardPage() {
  const session = await auth();
  if (!session || !session.user.clientId) redirect("/login");

  const clientId = session.user.clientId;
  const periodStart = getCurrentPeriodStart();

  const [client, quota, projects] = await Promise.all([
    prisma.client.findUniqueOrThrow({
      where: { id: clientId },
      include: { package: true },
    }),
    prisma.quotaUsage.findUnique({
      where: { clientId_periodStart: { clientId, periodStart } },
    }),
    prisma.project.findMany({
      where: { clientId, status: { notIn: ["cancelled"] } },
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: {
        client: { select: { id: true, name: true, slug: true } },
        deliverables: {
          where: { isCurrent: true },
          select: { id: true, videoUrl: true, label: true, isCurrent: true },
        },
      },
    }),
  ]);

  const activeStatuses = ["submitted", "brief_review", "filming", "editing", "internal_review", "client_review", "revisions"];
  const activeProjects = projects.filter((p) => activeStatuses.includes(p.status)).length;
  const inReview = projects.filter((p) => p.status === "client_review").length;
  const completed = projects.filter((p) => p.status === "completed").length;

  const quotaUsed = quota?.videosUsed ?? 0;
  const quotaAllowed = quota?.videosAllowed ?? client.package.videosPerMonth;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back, ${session.user.name?.split(" ")[0]}`}
        description="Here's what's happening with your video production."
      >
        <Link href="/projects/new">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            New video request
          </Button>
        </Link>
      </PageHeader>

      {/* Stats row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Active projects"
          value={activeProjects}
          icon={FolderKanban}
          trend="Currently in production"
        />
        <StatCard
          label="Awaiting your review"
          value={inReview}
          icon={Eye}
          iconColor="text-violet-600"
          iconBg="bg-violet-50"
          trend={inReview > 0 ? "Action required" : "All clear"}
        />
        <StatCard
          label="Completed"
          value={completed}
          icon={CheckCircle}
          iconColor="text-green-600"
          iconBg="bg-green-50"
          trend="Total this month"
        />
      </div>

      {/* Quota */}
      <QuotaWidget
        used={quotaUsed}
        allowed={quotaAllowed}
        periodStart={quota?.periodStart ?? periodStart}
        packageName={client.package.name}
      />

      {/* Recent projects */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Recent projects</h2>
          <Link href="/projects" className="text-sm text-brand-600 hover:text-brand-700 font-medium">
            View all
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
            <FolderKanban className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-500">No projects yet</p>
            <p className="mt-1 text-sm text-gray-400">Submit your first video request to get started.</p>
            <Link href="/projects/new" className="mt-4 inline-block">
              <Button size="sm">
                <Plus className="h-4 w-4" />
                New video request
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                role="client"
                href={`/projects/${project.id}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
