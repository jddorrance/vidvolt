import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CLIENT_STATUS_LABELS, formatDate, formatDateRelative, getProgressPercent } from "@/lib/utils";
import { StatusBadge } from "@/components/projects/status-badge";
import { RevisionTracker } from "@/components/projects/revision-tracker";
import { CommentThread } from "@/components/projects/comment-thread";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Calendar, Film } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Project" };

export default async function ClientProjectPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session || !session.user.clientId) redirect("/login");

  const project = await prisma.project.findFirst({
    where: { id: params.id, clientId: session.user.clientId },
    include: {
      client: { include: { package: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      deliverables: { orderBy: { version: "asc" } },
      comments: {
        where: { isInternal: false },
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, name: true, role: true } } },
      },
    },
  });

  if (!project) notFound();

  const currentDeliverable = project.deliverables.find((d) => d.isCurrent);
  const brief = project.brief as Record<string, string>;
  const progress = getProgressPercent(project.status);
  const isComplete = project.status === "completed";

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to projects
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{project.title}</h1>
          <p className="mt-1 text-sm text-gray-500">
            Submitted {formatDateRelative(project.createdAt)}
            {project.dueDate && ` · Due ${formatDate(project.dueDate)}`}
          </p>
        </div>
        <StatusBadge status={project.status} role="client" />
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{CLIENT_STATUS_LABELS[project.status]}</span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-gray-100">
          <div
            className={`h-2 rounded-full transition-all ${isComplete ? "bg-green-500" : "bg-brand-500"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        {/* Step labels */}
        <div className="flex justify-between text-[10px] text-gray-400">
          {["Submitted", "In Production", "Your Review", "Completed"].map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          {/* Video review */}
          {currentDeliverable ? (
            <Card padding="none">
              <div className="p-5 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Film className="h-4 w-4 text-gray-400" />
                    <h3 className="text-sm font-semibold text-gray-900">
                      {currentDeliverable.label}
                    </h3>
                  </div>
                  {project.deliverables.length > 1 && (
                    <span className="text-xs text-gray-400">
                      Version {currentDeliverable.version} of {project.deliverables.length}
                    </span>
                  )}
                </div>
              </div>
              <div className="aspect-video bg-gray-900">
                <iframe
                  src={currentDeliverable.videoUrl}
                  className="h-full w-full"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  title={currentDeliverable.label}
                />
              </div>
            </Card>
          ) : (
            <Card className="text-center py-12">
              <Film className="mx-auto h-10 w-10 text-gray-200" />
              <p className="mt-3 text-sm font-medium text-gray-500">Video not ready yet</p>
              <p className="mt-1 text-sm text-gray-400">
                We&apos;ll notify you as soon as your video is ready for review.
              </p>
            </Card>
          )}

          {/* Comments */}
          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Feedback &amp; comments</h3>
            <CommentThread
              projectId={project.id}
              comments={project.comments as Parameters<typeof CommentThread>[0]["comments"]}
              currentUserId={session.user.id}
              currentUserRole="client"
              projectStatus={project.status}
              deliverableId={currentDeliverable?.id}
            />
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Revisions */}
          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Revisions</h3>
            <RevisionTracker
              used={project.revisionsUsed}
              allowed={project.revisionsAllowed}
            />
          </Card>

          {/* Details */}
          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Project details</h3>
            <dl className="space-y-2.5">
              {project.dueDate && (
                <div className="flex items-start gap-2">
                  <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div>
                    <dt className="text-xs text-gray-400">Due date</dt>
                    <dd className="text-sm font-medium text-gray-900">{formatDate(project.dueDate)}</dd>
                  </div>
                </div>
              )}
              <div>
                <dt className="text-xs text-gray-400">Submitted</dt>
                <dd className="text-sm font-medium text-gray-900">{formatDate(project.createdAt)}</dd>
              </div>
              {isComplete && project.completedAt && (
                <div>
                  <dt className="text-xs text-gray-400">Completed</dt>
                  <dd className="text-sm font-medium text-green-700">{formatDate(project.completedAt)}</dd>
                </div>
              )}
            </dl>
          </Card>

          {/* Brief summary */}
          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Your brief</h3>
            <dl className="space-y-2.5 text-sm">
              {[
                ["Type", brief.videoType],
                ["Duration", brief.duration],
                ["Tone", brief.tone],
                ["Audience", brief.targetAudience],
              ].map(([label, value]) =>
                value ? (
                  <div key={label}>
                    <dt className="text-xs text-gray-400">{label}</dt>
                    <dd className="font-medium text-gray-900">{value}</dd>
                  </div>
                ) : null
              )}
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
