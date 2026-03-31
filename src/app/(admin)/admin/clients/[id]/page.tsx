import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentPeriodStart, formatDate, formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/projects/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Client Detail" };

export default async function AdminClientDetailPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session || session.user.role !== "admin") redirect("/login");

  const periodStart = getCurrentPeriodStart();

  const [client, quota, projects] = await Promise.all([
    prisma.client.findUnique({
      where: { id: params.id },
      include: {
        package: true,
        users: { select: { id: true, name: true, email: true, isActive: true, createdAt: true } },
      },
    }),
    prisma.quotaUsage.findUnique({
      where: { clientId_periodStart: { clientId: params.id, periodStart } },
    }),
    prisma.project.findMany({
      where: { clientId: params.id },
      orderBy: { updatedAt: "desc" },
      include: { assignedTo: { select: { name: true } } },
    }),
  ]);

  if (!client) notFound();

  const used = quota?.videosUsed ?? 0;
  const allowed = quota?.videosAllowed ?? client.package.videosPerMonth;

  return (
    <div className="space-y-8">
      <Link href="/admin/clients" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to clients
      </Link>

      <PageHeader title={client.name}>
        <Badge color={client.isActive ? "green" : "gray"}>
          {client.isActive ? "Active" : "Inactive"}
        </Badge>
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Projects */}
          <Card padding="none">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900">
                Projects <span className="ml-1 text-gray-400 font-normal">({projects.length})</span>
              </h3>
            </div>
            {projects.length === 0 ? (
              <p className="px-5 py-8 text-sm text-gray-400 text-center">No projects yet.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/admin/projects/${project.id}`}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 group-hover:text-brand-600 truncate">
                        {project.title}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatDate(project.createdAt)}
                        {project.assignedTo && ` · ${project.assignedTo.name}`}
                      </p>
                    </div>
                    <StatusBadge status={project.status} role="admin" />
                    <ArrowRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-brand-500" />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* Team */}
          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Team members <span className="ml-1 text-gray-400 font-normal">({client.users.length})</span>
            </h3>
            <div className="space-y-2">
              {client.users.map((user) => (
                <div key={user.id} className="flex items-center gap-3 rounded-lg border border-gray-100 px-3 py-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-700 text-xs font-bold">
                    {user.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{user.name}</p>
                    <p className="text-xs text-gray-400">{user.email}</p>
                  </div>
                  <Badge color={user.isActive ? "green" : "gray"}>
                    {user.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Package</h3>
            <div className="space-y-2.5 text-sm">
              <div>
                <p className="text-xs text-gray-400">Plan</p>
                <p className="font-semibold text-gray-900">{client.package.name}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Monthly price</p>
                <p className="font-medium text-gray-900">{formatCurrency(client.package.pricePence)}/mo</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Videos / month</p>
                <p className="font-medium text-gray-900">{client.package.videosPerMonth}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Max revisions</p>
                <p className="font-medium text-gray-900">{client.package.maxRevisions} per project</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">SLA</p>
                <p className="font-medium text-gray-900">{client.package.slaDays} days</p>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">This month&apos;s quota</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Used</span>
                <span className="text-sm font-semibold text-gray-900">{used}/{allowed}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-gray-100">
                <div
                  className={`h-2 rounded-full ${used >= allowed ? "bg-red-500" : "bg-brand-500"}`}
                  style={{ width: `${Math.min((used / allowed) * 100, 100)}%` }}
                />
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Account</h3>
            <div className="space-y-1.5 text-sm">
              <div>
                <p className="text-xs text-gray-400">Client since</p>
                <p className="font-medium text-gray-900">{formatDate(client.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Slug</p>
                <p className="font-medium text-gray-500 font-mono text-xs">{client.slug}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
