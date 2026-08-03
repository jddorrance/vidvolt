import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(pence: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 0,
  }).format(pence / 100);
}

export function formatDate(date: Date | string | number): string {
  return format(new Date(date), "d MMM yyyy");
}

export function formatDateRelative(date: Date | string): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

// ─── Project Status ───────────────────────────────────────────────
// Defined as a string union — SQLite stores status as plain strings

export type ProjectStatus =
  | "submitted"
  | "brief_review"
  | "filming"
  | "editing"
  | "internal_review"
  | "client_review"
  | "revisions"
  | "completed"
  | "cancelled";

export const CLIENT_STATUS_LABELS: Record<ProjectStatus, string> = {
  submitted: "Submitted",
  brief_review: "In Production",
  filming: "In Production",
  editing: "In Production",
  internal_review: "In Production",
  client_review: "Your Review",
  revisions: "Revision Requested",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const ADMIN_STATUS_LABELS: Record<ProjectStatus, string> = {
  submitted: "Submitted",
  brief_review: "Brief Review",
  filming: "Filming",
  editing: "Editing",
  internal_review: "Internal Review",
  client_review: "Client Review",
  revisions: "Revisions",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const STATUS_ORDER: ProjectStatus[] = [
  "submitted",
  "brief_review",
  "filming",
  "editing",
  "internal_review",
  "client_review",
  "revisions",
  "completed",
];

export const ADMIN_NEXT_STATUSES: Partial<Record<ProjectStatus, ProjectStatus[]>> = {
  submitted: ["brief_review", "cancelled"],
  brief_review: ["filming", "cancelled"],
  filming: ["editing"],
  editing: ["internal_review"],
  internal_review: ["client_review"],
  client_review: ["revisions", "completed"],
  revisions: ["editing", "completed"],
};

export function getStatusColor(
  status: ProjectStatus
): "blue" | "amber" | "violet" | "green" | "red" | "gray" {
  switch (status) {
    case "submitted":
      return "blue";
    case "brief_review":
    case "filming":
    case "editing":
    case "internal_review":
    case "revisions":
      return "amber";
    case "client_review":
      return "violet";
    case "completed":
      return "green";
    case "cancelled":
      return "red";
    default:
      return "gray";
  }
}

export function getProgressPercent(status: ProjectStatus): number {
  const idx = STATUS_ORDER.indexOf(status);
  if (idx === -1) return 0;
  return Math.round(((idx + 1) / STATUS_ORDER.length) * 100);
}

// ─── Quota ────────────────────────────────────────────────────────

export function getQuotaPercent(used: number, allowed: number): number {
  if (allowed === 0) return 100;
  return Math.min(Math.round((used / allowed) * 100), 100);
}

export function getCurrentPeriodStart(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}
