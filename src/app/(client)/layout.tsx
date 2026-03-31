import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { prisma } from "@/lib/prisma";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role === "admin") redirect("/admin/dashboard");

  const client = session.user.clientId
    ? await prisma.client.findUnique({ where: { id: session.user.clientId } })
    : null;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar
        role="client"
        userName={session.user.name ?? session.user.email}
        clientName={client?.name}
      />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
