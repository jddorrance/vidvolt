import { cn } from "@/lib/utils";

type Color = "blue" | "amber" | "violet" | "green" | "red" | "gray";

interface BadgeProps {
  color?: Color;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}

const colorMap: Record<Color, string> = {
  blue: "bg-blue-50 text-blue-700 ring-blue-600/20",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
  green: "bg-green-50 text-green-700 ring-green-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/20",
  gray: "bg-gray-100 text-gray-600 ring-gray-500/20",
};

const dotColorMap: Record<Color, string> = {
  blue: "bg-blue-500",
  amber: "bg-amber-500",
  violet: "bg-violet-500",
  green: "bg-green-500",
  red: "bg-red-500",
  gray: "bg-gray-400",
};

export function Badge({ color = "gray", children, className, dot = false }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        colorMap[color],
        className
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dotColorMap[color])} />}
      {children}
    </span>
  );
}
