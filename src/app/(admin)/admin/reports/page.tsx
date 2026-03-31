import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentPeriodStart, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reports" };

export default async function AdminReportsPage() {
  const session = await auth();
  if (!session || session.user.role !== "admin") redirect("/login");

  const periodStart = getCurrentPeriodStart();

  const clientUsage = await prisma.client.findMany({
    where: { isActive: true },
    include: {
      package: { select: { name: true, videosPerMonth: true } },
      quotaUsage: { where: { periodStart }, take: 1 },
      _count: {
        select: {
          projects: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  // Completed this month per client
  const completedThisMonth = await prisma.project.groupBy({
    by: ["clientId"],
    where: { status: "completed", completedAt: { gte: periodStart } },
    _count: true,
  });
  const completedMap = Object.fromEntries(completedThisMonth.map((r) => [r.clientId, r._count]));

  const totalVideos = clientUsage.reduce((sum, c) => sum + (c.quotaUsage[0]?.videosUsed ?? 0), 0);
  const totalCapacity = clientUsage.reduce((sum, c) => sum + (c.quotaUsage[0]?.videosAllowed ?? c.package.videosPerMonth), 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Reports"
        description={`Usage for ${new Date().toLocaleString("en-GB", { month: "long", year: "numeric" })}`}
      />

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <p className="text-sm text-gray-500">Total videos produced</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{totalVideos}</p>
          <p className="mt-1 text-xs text-gray-400">of {totalCapacity} capacity</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Active clients</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{clientUsage.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Utilisation rate</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {totalCapacity > 0 ? Math.round((totalVideos / totalCapacity) * 100) : 0}%
          </p>
        </Card>
      </div>

      {/* Per-client table */}
      <Card padding="none">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900">Usage by client</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Videos used</th>
                <th className="px-5 py-3">Capacity</th>
                <th className="px-5 py-3">Utilisation</th>
                <th className="px-5 py-3">Completed this month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {clientUsage.map((client) => {
                const used = client.quotaUsage[0]?.videosUsed ?? 0;
                const allowed = client.quotaUsage[0]?.videosAllowed ?? client.package.videosPerMonth;
                const utilisation = allowed > 0 ? Math.round((used / allowed) * 100) : 0;
                const completed = completedMap[client.id] ?? 0;

                return (
                  <tr key={client.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-medium text-gray-900">{client.name}</td>
                    <td className="px-5 py-3 text-gray-500">{client.package.name}</td>
                    <td className="px-5 py-3 font-semibold text-gray-900">{used}</td>
                    <td className="px-5 py-3 text-gray-500">{allowed}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-gray-100">
                          <div
                            className={`h-1.5 rounded-full ${utilisation >= 90 ? "bg-red-500" : utilisation >= 70 ? "bg-amber-500" : "bg-brand-500"}`}
                            style={{ width: `${utilisation}%` }}
                          />
                        </div>
                        <span className="text-gray-700">{utilisation}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-gray-700">{completed}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
