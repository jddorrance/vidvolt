import { Project, Client, Package, User, Comment, Deliverable, QuotaUsage } from "@prisma/client";
import { type ProjectStatus } from "@/lib/utils";

// ── Augment NextAuth session ──────────────────────────────────────

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: string;
      clientId?: string;
    };
  }
}

// ── Composed types used across the app ───────────────────────────

export type ProjectWithRelations = Project & {
  client: Client & { package: Package };
  createdBy: Pick<User, "id" | "name" | "email">;
  assignedTo: Pick<User, "id" | "name" | "email"> | null;
  deliverables: Deliverable[];
  comments: (Comment & { user: Pick<User, "id" | "name" | "role"> })[];
};

export type ProjectSummary = Pick<
  Project,
  "id" | "title" | "status" | "revisionsUsed" | "revisionsAllowed" | "dueDate" | "createdAt" | "updatedAt"
> & {
  client: Pick<Client, "id" | "name" | "slug">;
  deliverables: Pick<Deliverable, "id" | "isCurrent" | "videoUrl" | "label">[];
};

export type DashboardData = {
  client: Client & { package: Package };
  quota: {
    used: number;
    allowed: number;
    periodStart: Date;
  };
  stats: {
    activeProjects: number;
    inReview: number;
    completedThisMonth: number;
  };
  recentProjects: ProjectSummary[];
};

export type AdminDashboardData = {
  totalClients: number;
  activeProjects: number;
  completedThisMonth: number;
  pendingReview: number;
  recentProjects: (ProjectSummary & { client: Pick<Client, "id" | "name" | "slug"> })[];
};

export type { ProjectStatus };
