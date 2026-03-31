"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Film,
  Library,
  Users,
  Package,
  BarChart3,
  LogOut,
  Zap,
  FolderKanban,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

const clientNav: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Projects", href: "/projects", icon: FolderKanban },
  { label: "Completed Library", href: "/library", icon: Library },
];

const adminNav: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Projects", href: "/admin/projects", icon: FolderKanban },
  { label: "Clients", href: "/admin/clients", icon: Users },
  { label: "Packages", href: "/admin/packages", icon: Package },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
];

interface SidebarProps {
  role: "admin" | "client";
  userName: string;
  clientName?: string;
}

export function Sidebar({ role, userName, clientName }: SidebarProps) {
  const pathname = usePathname();
  const nav = role === "admin" ? adminNav : clientNav;

  return (
    <aside className="flex h-screen w-60 flex-col bg-slate-900 text-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2.5 px-5 border-b border-slate-800">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
          <Zap className="h-4 w-4 text-white" strokeWidth={2.5} />
        </div>
        <span className="text-base font-bold tracking-tight">VideoVolt</span>
        {role === "admin" && (
          <span className="ml-auto rounded-full bg-brand-600/20 px-2 py-0.5 text-[10px] font-semibold text-brand-400 uppercase tracking-wider">
            Admin
          </span>
        )}
      </div>

      {/* Client context */}
      {role === "client" && clientName && (
        <div className="px-5 py-3 border-b border-slate-800">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Organisation</p>
          <p className="mt-0.5 text-sm font-semibold text-white truncate">{clientName}</p>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {nav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-600 text-white"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-slate-800 px-3 py-4">
        <div className="mb-3 px-3">
          <p className="text-sm font-medium text-white truncate">{userName}</p>
          <p className="text-xs text-slate-400 capitalize">{role}</p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
