import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentPeriodStart, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Clients" };

export default async function AdminClientsPage() {
  const session = await auth();
  if (!session || session.user.role !== "admin") redirect("/login");

  const periodStart = getCurrentPeriodStart();

  const clients = await prisma.client.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      package: { select: { id: true, name: true, videosPerMonth: true } },
      _count: { select: { users: true, projects: true } },
      quotaUsage: {
        where: { periodStart },
        take: 1,
      },
    },
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Clients"
        description={`${clients.length} client${clients.length === 1 ? "" : "s"}`}
      />

      <Card padding="none">
        <div className="divide-y divide-gray-100">
          {clients.length === 0 && (
            <p className="px-6 py-8 text-sm text-gray-400 text-center">No clients yet.</p>
          )}
          {clients.map((client) => {
            const quota = client.quotaUsage[0];
            const used = quota?.videosUsed ?? 0;
            const allowed = quota?.videosAllowed ?? client.package.videosPerMonth;
            const isLow = allowed - used <= 1;
            const isExhausted = used >= allowed;

            return (
              <Link
                key={client.id}
                href={`/admin/clients/${client.id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors group"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 font-bold text-sm">
                  {client.name.charAt(0)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-gray-900 group-hover:text-brand-600">
                      {client.name}
                    </p>
                    <Badge color={client.isActive ? "green" : "gray"}>
                      {client.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="mt-0.5 flex items-center gap-3 text-xs text-gray-400">
                    <span>{client.package.name} plan</span>
                    <span>{client._count.users} user{client._count.users !== 1 ? "s" : ""}</span>
                    <span>{client._count.projects} project{client._count.projects !== 1 ? "s" : ""}</span>
                    <span>Since {formatDate(client.createdAt)}</span>
                  </div>
                </div>

                {/* Quota pill */}
                <div className="text-right">
                  <p className={`text-sm font-semibold ${isExhausted ? "text-red-600" : isLow ? "text-amber-600" : "text-gray-700"}`}>
                    {used}/{allowed}
                  </p>
                  <p className="text-xs text-gray-400">videos used</p>
                </div>

                <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-brand-500 shrink-0" />
              </Link>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
