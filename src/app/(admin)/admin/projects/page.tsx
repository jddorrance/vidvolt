import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ADMIN_STATUS_LABELS, formatDate, formatDateRelative } from "@/lib/utils";
import { StatusBadge } from "@/components/projects/status-badge";
import { RevisionTracker } from "@/components/projects/revision-tracker";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { ArrowRight, Calendar } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { ProjectStatus } from "@prisma/client";

export const metadata: Metadata = { title: "All Projects" };

const STATUS_GROUPS: { label: string; statuses: ProjectStatus[] }[] = [
  { label: "Needs attention", statuses: ["submitted", "client_review"] },
  { label: "In production", statuses: ["brief_review", "filming", "editing", "internal_review", "revisions"] },
  { label: "Completed", statuses: ["completed"] },
];

export default async function AdminProjectsPage() {
  const session = await auth();
  if (!session || session.user.role !== "admin") redirect("/login");

  const projects = await prisma.project.findMany({
    where: { status: { notIn: ["cancelled"] } },
    orderBy: { updatedAt: "desc" },
    include: {
      client: { select: { id: true, name: true, slug: true } },
      assignedTo: { select: { id: true, name: true } },
    },
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="All Projects"
        description={`${projects.length} active project${projects.length === 1 ? "" : "s"}`}
      />

      {STATUS_GROUPS.map((group) => {
        const groupProjects = projects.filter((p) => group.statuses.includes(p.status));
        if (groupProjects.length === 0) return null;
        return (
          <section key={group.label}>
            <h2 className="text-sm font-semibold text-gray-700 mb-3">
              {group.label}
              <span className="ml-2 text-gray-400 font-normal">({groupProjects.length})</span>
            </h2>
            <Card padding="none">
              <div className="divide-y divide-gray-100">
                {groupProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/admin/projects/${project.id}`}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-brand-600">
                          {project.title}
                        </p>
                        <StatusBadge status={project.status} role="admin" />
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-gray-400">
                        <span className="font-medium text-gray-600">{project.client.name}</span>
                        {project.assignedTo && <span>Assigned to {project.assignedTo.name}</span>}
                        {project.dueDate && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(project.dueDate)}
                          </span>
                        )}
                        <span>Updated {formatDateRelative(project.updatedAt)}</span>
                      </div>
                    </div>
                    <RevisionTracker used={project.revisionsUsed} allowed={project.revisionsAllowed} />
                    <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-brand-500 shrink-0" />
                  </Link>
                ))}
              </div>
            </Card>
          </section>
        );
      })}
    </div>
  );
}
