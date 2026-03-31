import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProjectCard } from "@/components/projects/project-card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Plus, FolderKanban } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "My Projects" };

export default async function ProjectsPage() {
  const session = await auth();
  if (!session || !session.user.clientId) redirect("/login");

  const projects = await prisma.project.findMany({
    where: { clientId: session.user.clientId, status: { notIn: ["cancelled"] } },
    orderBy: { updatedAt: "desc" },
    include: {
      client: { select: { id: true, name: true, slug: true } },
      deliverables: {
        where: { isCurrent: true },
        select: { id: true, videoUrl: true, label: true, isCurrent: true },
      },
    },
  });

  const active = projects.filter((p) => p.status !== "completed");
  const completed = projects.filter((p) => p.status === "completed");

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Projects"
        description={`${projects.length} project${projects.length === 1 ? "" : "s"} total`}
      >
        <Link href="/projects/new">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            New request
          </Button>
        </Link>
      </PageHeader>

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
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
        <div className="space-y-8">
          {active.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-700 mb-4">
                In progress <span className="ml-1.5 text-gray-400 font-normal">({active.length})</span>
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {active.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    role="client"
                    href={`/projects/${project.id}`}
                  />
                ))}
              </div>
            </section>
          )}

          {completed.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-700 mb-4">
                Completed <span className="ml-1.5 text-gray-400 font-normal">({completed.length})</span>
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {completed.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    role="client"
                    href={`/projects/${project.id}`}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
