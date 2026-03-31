import { getQuotaPercent, formatDate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface QuotaWidgetProps {
  used: number;
  allowed: number;
  periodStart: Date | string;
  packageName: string;
}

export function QuotaWidget({ used, allowed, periodStart, packageName }: QuotaWidgetProps) {
  const percent = getQuotaPercent(used, allowed);
  const remaining = allowed - used;
  const isLow = remaining <= 1;
  const isExhausted = remaining <= 0;

  return (
    <Card>
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-sm font-medium text-gray-500">Monthly quota</p>
          <p className="mt-1 text-xs text-gray-400">{packageName} plan · resets {formatDate(new Date(periodStart).setMonth(new Date(periodStart).getMonth() + 1))}</p>
        </div>
        <span
          className={cn(
            "text-2xl font-bold",
            isExhausted ? "text-red-600" : isLow ? "text-amber-600" : "text-gray-900"
          )}
        >
          {used}/{allowed}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2.5 w-full rounded-full bg-gray-100">
        <div
          className={cn(
            "h-2.5 rounded-full transition-all",
            isExhausted ? "bg-red-500" : isLow ? "bg-amber-500" : "bg-brand-500"
          )}
          style={{ width: `${percent}%` }}
        />
      </div>

      <p className={cn("mt-2 text-xs", isExhausted ? "text-red-600 font-medium" : "text-gray-400")}>
        {isExhausted
          ? "Quota reached — contact us to upgrade"
          : `${remaining} video${remaining === 1 ? "" : "s"} remaining this month`}
      </p>
    </Card>
  );
}
