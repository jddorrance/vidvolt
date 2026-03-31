"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ADMIN_STATUS_LABELS, ADMIN_NEXT_STATUSES, formatDate, formatDateRelative } from "@/lib/utils";
import { StatusBadge } from "@/components/projects/status-badge";
import { RevisionTracker } from "@/components/projects/revision-tracker";
import { CommentThread } from "@/components/projects/comment-thread";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Film, ChevronDown, Plus, Calendar, User } from "lucide-react";
import Link from "next/link";
import { ProjectStatus } from "@prisma/client";

type Project = {
  id: string;
  title: string;
  status: ProjectStatus;
  revisionsUsed: number;
  revisionsAllowed: number;
  dueDate?: string | null;
  completedAt?: string | null;
  adminNotes?: string | null;
  createdAt: string;
  brief: Record<string, string>;
  client: { id: string; name: string; slug: string; package: { name: string } };
  createdBy: { id: string; name: string; email: string };
  assignedTo?: { id: string; name: string } | null;
  deliverables: Array<{ id: string; version: number; label: string; videoUrl: string; isCurrent: boolean; createdAt: string }>;
  comments: Array<{ id: string; body: string; isInternal: boolean; createdAt: string; user: { id: string; name: string; role: string } }>;
};

export default function AdminProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [attachingVideo, setAttachingVideo] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoLabel, setVideoLabel] = useState("");
  const [showAttachForm, setShowAttachForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProject = useCallback(async () => {
    const res = await fetch(`/api/projects/${params.id}`);
    if (res.ok) setProject(await res.json());
    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  async function updateStatus(status: ProjectStatus) {
    if (!project) return;
    setStatusUpdating(true);
    setError(null);
    const res = await fetch(`/api/projects/${project.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated = await res.json();
      setProject((p) => p ? { ...p, ...updated } : p);
    } else {
      const data = await res.json();
      setError(data.error);
    }
    setStatusUpdating(false);
  }

  async function attachDeliverable(e: React.FormEvent) {
    e.preventDefault();
    if (!project || !videoUrl || !videoLabel) return;
    setAttachingVideo(true);
    setError(null);
    const res = await fetch(`/api/projects/${project.id}/deliverables`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoUrl, label: videoLabel }),
    });
    if (res.ok) {
      setShowAttachForm(false);
      setVideoUrl("");
      setVideoLabel("");
      await fetchProject();
    } else {
      const data = await res.json();
      setError(data.error);
    }
    setAttachingVideo(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      </div>
    );
  }

  if (!project) return <p className="text-sm text-gray-500">Project not found.</p>;

  const currentDeliverable = project.deliverables.find((d) => d.isCurrent);
  const nextStatuses = ADMIN_NEXT_STATUSES[project.status] ?? [];

  return (
    <div className="space-y-6">
      <Link href="/admin/projects" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to projects
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs text-gray-400 font-medium">{project.client.name}</p>
          <h1 className="text-xl font-bold text-gray-900 mt-0.5">{project.title}</h1>
          <p className="mt-1 text-xs text-gray-400">
            Submitted {formatDateRelative(project.createdAt)}
            {project.dueDate && ` · Due ${formatDate(project.dueDate)}`}
          </p>
        </div>
        <StatusBadge status={project.status} role="admin" />
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status management */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900">Production status</h3>
              <RevisionTracker used={project.revisionsUsed} allowed={project.revisionsAllowed} />
            </div>

            {nextStatuses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {nextStatuses.map((status) => (
                  <Button
                    key={status}
                    variant={status === "completed" ? "primary" : status === "cancelled" ? "danger" : "outline"}
                    size="sm"
                    loading={statusUpdating}
                    onClick={() => updateStatus(status)}
                  >
                    {status === "completed" ? "Mark complete" : `Move to: ${ADMIN_STATUS_LABELS[status]}`}
                  </Button>
                ))}
              </div>
            )}

            {project.status === "completed" && (
              <div className="flex items-center gap-2 text-sm text-green-700">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Completed {project.completedAt ? formatDate(project.completedAt) : ""}
              </div>
            )}
          </Card>

          {/* Video deliverable */}
          <Card padding="none">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-gray-400" />
                <h3 className="text-sm font-semibold text-gray-900">Video deliverable</h3>
              </div>
              <Button size="sm" variant="outline" onClick={() => setShowAttachForm(!showAttachForm)}>
                <Plus className="h-3.5 w-3.5" />
                {currentDeliverable ? "Attach new version" : "Attach video"}
              </Button>
            </div>

            {showAttachForm && (
              <form onSubmit={attachDeliverable} className="p-5 border-b border-gray-100 space-y-3 bg-gray-50">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Label"
                    placeholder="e.g. Draft 1, Revision 1, Final"
                    value={videoLabel}
                    onChange={(e) => setVideoLabel(e.target.value)}
                  />
                  <Input
                    label="Video URL (Vimeo)"
                    placeholder="https://player.vimeo.com/video/..."
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" size="sm" loading={attachingVideo}>
                    Attach &amp; send to client review
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setShowAttachForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            )}

            {currentDeliverable ? (
              <div className="aspect-video bg-gray-900">
                <iframe
                  src={currentDeliverable.videoUrl}
                  className="h-full w-full"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  title={currentDeliverable.label}
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Film className="h-8 w-8 text-gray-200" />
                <p className="mt-2 text-sm text-gray-400">No video attached yet</p>
              </div>
            )}

            {project.deliverables.length > 0 && (
              <div className="p-4 border-t border-gray-100">
                <p className="text-xs font-medium text-gray-500 mb-2">Version history</p>
                <div className="space-y-1">
                  {project.deliverables.map((d) => (
                    <div key={d.id} className="flex items-center gap-2 text-xs text-gray-500">
                      <span className={d.isCurrent ? "font-semibold text-gray-900" : ""}>{d.label}</span>
                      {d.isCurrent && <span className="text-brand-600 font-medium">(current)</span>}
                      <span className="text-gray-300">·</span>
                      <span>{formatDateRelative(d.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Comments (all, including internal) */}
          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Comments &amp; feedback</h3>
            <CommentThread
              projectId={project.id}
              comments={project.comments}
              currentUserId=""
              currentUserRole="admin"
              projectStatus={project.status}
              deliverableId={currentDeliverable?.id}
              onCommentAdded={(c) =>
                setProject((p) =>
                  p ? { ...p, comments: [...p.comments, c] } : p
                )
              }
            />
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Client</h3>
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-gray-900">{project.client.name}</p>
              <p className="text-xs text-gray-400">{project.client.package.name} plan</p>
              <Link href={`/admin/clients/${project.client.id}`} className="text-xs text-brand-600 hover:text-brand-700">
                View client
              </Link>
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Details</h3>
            <dl className="space-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-gray-400 flex items-center gap-1"><User className="h-3 w-3" /> Submitted by</dt>
                <dd className="font-medium text-gray-900">{project.createdBy.name}</dd>
              </div>
              {project.dueDate && (
                <div>
                  <dt className="text-xs text-gray-400 flex items-center gap-1"><Calendar className="h-3 w-3" /> Due date</dt>
                  <dd className="font-medium text-gray-900">{formatDate(project.dueDate)}</dd>
                </div>
              )}
            </dl>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Brief</h3>
            <dl className="space-y-2.5 text-sm">
              {[
                ["Type", project.brief.videoType],
                ["Duration", project.brief.duration],
                ["Tone", project.brief.tone],
                ["Audience", project.brief.targetAudience],
                ["Key message", project.brief.keyMessage],
              ].map(([label, value]) =>
                value ? (
                  <div key={label}>
                    <dt className="text-xs text-gray-400">{label}</dt>
                    <dd className="font-medium text-gray-900">{value}</dd>
                  </div>
                ) : null
              )}
              {project.brief.additionalNotes && (
                <div>
                  <dt className="text-xs text-gray-400">Notes</dt>
                  <dd className="text-gray-700 text-xs mt-0.5">{project.brief.additionalNotes}</dd>
                </div>
              )}
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
