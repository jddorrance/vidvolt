import { Badge } from "@/components/ui/badge";
import { CLIENT_STATUS_LABELS, ADMIN_STATUS_LABELS, getStatusColor } from "@/lib/utils";
import { ProjectStatus } from "@prisma/client";

interface StatusBadgeProps {
  status: ProjectStatus;
  role?: "admin" | "client";
  dot?: boolean;
}

export function StatusBadge({ status, role = "client", dot = true }: StatusBadgeProps) {
  const label = role === "admin" ? ADMIN_STATUS_LABELS[status] : CLIENT_STATUS_LABELS[status];
  const color = getStatusColor(status);
  return (
    <Badge color={color} dot={dot}>
      {label}
    </Badge>
  );
}
