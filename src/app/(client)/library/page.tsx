import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { Library, Play, ExternalLink } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Video Library" };

export default async function LibraryPage() {
  const session = await auth();
  if (!session || !session.user.clientId) redirect("/login");

  const completedProjects = await prisma.project.findMany({
    where: { clientId: session.user.clientId, status: "completed" },
    orderBy: { completedAt: "desc" },
    include: {
      deliverables: { orderBy: { version: "desc" }, take: 1 },
    },
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Video Library"
        description={`${completedProjects.length} completed video${completedProjects.length === 1 ? "" : "s"}`}
      />

      {completedProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <Library className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-500">No completed videos yet</p>
          <p className="mt-1 text-sm text-gray-400">Finished projects will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {completedProjects.map((project) => {
            const deliverable = project.deliverables[0];
            return (
              <Card key={project.id} padding="none" className="overflow-hidden group">
                {/* Thumbnail / preview */}
                <div className="relative aspect-video bg-slate-900">
                  {deliverable ? (
                    <>
                      <iframe
                        src={`${deliverable.videoUrl}?background=1`}
                        className="h-full w-full pointer-events-none"
                        title={project.title}
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90">
                          <Play className="h-5 w-5 text-gray-900 ml-0.5" fill="currentColor" />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Play className="h-8 w-8 text-slate-600" />
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <Link
                    href={`/projects/${project.id}`}
                    className="text-sm font-semibold text-gray-900 hover:text-brand-600 line-clamp-2"
                  >
                    {project.title}
                  </Link>
                  <p className="mt-1 text-xs text-gray-400">
                    Completed {project.completedAt ? formatDate(project.completedAt) : ""}
                  </p>

                  {deliverable && (
                    <a
                      href={deliverable.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Open in Vimeo
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
