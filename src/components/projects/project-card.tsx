import Link from "next/link";
import { cn, formatDate, formatDateRelative, getProgressPercent, type ProjectStatus } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "./status-badge";
import { RevisionTracker } from "./revision-tracker";
import { Calendar, ArrowRight } from "lucide-react";

interface ProjectCardProps {
  project: {
    id: string;
    title: string;
    status: string;
    revisionsUsed: number;
    revisionsAllowed: number;
    dueDate?: Date | string | null;
    updatedAt: Date | string;
    client?: { name: string };
  };
  role?: "admin" | "client";
  href: string;
}

export function ProjectCard({ project, role = "client", href }: ProjectCardProps) {
  const progress = getProgressPercent(project.status as ProjectStatus);
  const isComplete = project.status === "completed";

  return (
    <Link href={href} className="group block">
      <Card className="transition-shadow hover:shadow-md" padding="none">
        {/* Progress bar */}
        <div className="h-1 w-full rounded-t-xl bg-gray-100">
          <div
            className={cn(
              "h-1 rounded-t-xl transition-all",
              isComplete ? "bg-green-500" : "bg-brand-500"
            )}
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-brand-600 transition-colors">
                {project.title}
              </p>
              {role === "admin" && project.client && (
                <p className="mt-0.5 text-xs text-gray-500">{project.client.name}</p>
              )}
            </div>
            <StatusBadge status={project.status} role={role} />
          </div>

          <div className="mt-4 flex items-center justify-between">
            <RevisionTracker used={project.revisionsUsed} allowed={project.revisionsAllowed} />
            <div className="flex items-center gap-3 text-xs text-gray-400">
              {project.dueDate && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatDate(project.dueDate as string)}
                </span>
              )}
              <span>{formatDateRelative(project.updatedAt as string)}</span>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 px-5 py-3 flex items-center justify-between">
          <span className="text-xs text-gray-400">View project</span>
          <ArrowRight className="h-3.5 w-3.5 text-gray-400 group-hover:text-brand-500 transition-colors" />
        </div>
      </Card>
    </Link>
  );
}
