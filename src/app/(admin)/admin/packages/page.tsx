import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Packages" };

export default async function AdminPackagesPage() {
  const session = await auth();
  if (!session || session.user.role !== "admin") redirect("/login");

  const packages = await prisma.package.findMany({
    orderBy: { pricePence: "asc" },
    include: { _count: { select: { clients: true } } },
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Packages"
        description="Manage the plans offered to clients."
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {packages.map((pkg) => {
          const features = pkg.features as string[];
          return (
            <Card key={pkg.id} className="relative">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-gray-900">{pkg.name}</h3>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {formatCurrency(pkg.pricePence)}
                    <span className="text-sm font-normal text-gray-400">/mo</span>
                  </p>
                </div>
                <Badge color={pkg.isActive ? "green" : "gray"}>
                  {pkg.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  {pkg.videosPerMonth} videos/month
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  {pkg.maxRevisions} revisions per project
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  {pkg.slaDays}-day turnaround
                </div>
                {features.map((f) => (
                  <div key={f} className="flex items-center gap-2 text-sm text-gray-600">
                    <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                    {f}
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-100 pt-3 mt-3">
                <p className="text-xs text-gray-400">
                  {pkg._count.clients} active client{pkg._count.clients !== 1 ? "s" : ""}
                </p>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
