import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateProjectStatusSchema } from "@/lib/validations";
import { ADMIN_NEXT_STATUSES } from "@/lib/utils";
import { ProjectStatus } from "@prisma/client";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = updateProjectStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });
  }

  const project = await prisma.project.findUnique({ where: { id: params.id } });
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const { status, adminNotes } = parsed.data;
  const nextAllowed = ADMIN_NEXT_STATUSES[project.status];

  if (nextAllowed && !nextAllowed.includes(status as ProjectStatus)) {
    return NextResponse.json(
      { error: `Cannot transition from ${project.status} to ${status}` },
      { status: 422 }
    );
  }

  const data: Record<string, unknown> = { status };
  if (adminNotes !== undefined) data.adminNotes = adminNotes;
  if (status === "completed") data.completedAt = new Date();

  const updated = await prisma.project.update({
    where: { id: params.id },
    data,
  });

  return NextResponse.json(updated);
}
