import { Badge } from "@/components/ui/badge";
import { CLIENT_STATUS_LABELS, ADMIN_STATUS_LABELS, getStatusColor, type ProjectStatus } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  role?: "admin" | "client";
  dot?: boolean;
}

export function StatusBadge({ status, role = "client", dot = true }: StatusBadgeProps) {
  const s = status as ProjectStatus;
  const label = role === "admin" ? ADMIN_STATUS_LABELS[s] : CLIENT_STATUS_LABELS[s];
  const color = getStatusColor(s);
  return (
    <Badge color={color} dot={dot}>
      {label}
    </Badge>
  );
}
