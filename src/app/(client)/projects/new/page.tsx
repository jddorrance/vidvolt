import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentPeriodStart } from "@/lib/utils";
import { BriefForm } from "@/components/projects/brief-form";
import { PageHeader } from "@/components/layout/page-header";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New Video Request" };

export default async function NewProjectPage() {
  const session = await auth();
  if (!session || !session.user.clientId) redirect("/login");

  const periodStart = getCurrentPeriodStart();
  const [client, quota] = await Promise.all([
    prisma.client.findUniqueOrThrow({
      where: { id: session.user.clientId },
      include: { package: true },
    }),
    prisma.quotaUsage.findUnique({
      where: { clientId_periodStart: { clientId: session.user.clientId, periodStart } },
    }),
  ]);

  const used = quota?.videosUsed ?? 0;
  const allowed = quota?.videosAllowed ?? client.package.videosPerMonth;
  const isQuotaExhausted = used >= allowed;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to projects
        </Link>
        <PageHeader
          title="New video request"
          description="Fill in your brief and we'll get started right away."
        />
      </div>

      {isQuotaExhausted ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center">
          <p className="text-sm font-semibold text-red-700">Monthly quota reached</p>
          <p className="mt-1 text-sm text-red-600">
            You&apos;ve used all {allowed} videos in your {client.package.name} plan this month.
          </p>
          <p className="mt-3 text-sm text-red-500">
            Contact VideoVolt to upgrade your plan or wait until next month.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
            <span className="font-medium text-gray-900">{allowed - used}</span> video{" "}
            {allowed - used === 1 ? "slot" : "slots"} remaining on your{" "}
            <span className="font-medium">{client.package.name}</span> plan this month.
          </div>
          <BriefForm />
        </>
      )}
    </div>
  );
}
