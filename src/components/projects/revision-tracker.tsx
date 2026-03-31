import { cn } from "@/lib/utils";

interface RevisionTrackerProps {
  used: number;
  allowed: number;
  className?: string;
}

export function RevisionTracker({ used, allowed, className }: RevisionTrackerProps) {
  const remaining = allowed - used;
  const isExhausted = remaining <= 0;
  const isLow = remaining === 1;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex gap-1">
        {Array.from({ length: allowed }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-2 w-6 rounded-full",
              i < used ? "bg-amber-400" : "bg-gray-200"
            )}
          />
        ))}
      </div>
      <span
        className={cn(
          "text-xs font-medium",
          isExhausted ? "text-red-600" : isLow ? "text-amber-600" : "text-gray-500"
        )}
      >
        {isExhausted
          ? "No revisions left"
          : `${remaining} revision${remaining === 1 ? "" : "s"} remaining`}
      </span>
    </div>
  );
}
