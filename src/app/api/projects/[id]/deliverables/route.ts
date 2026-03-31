import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { attachDeliverableSchema } from "@/lib/validations";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const project = await prisma.project.findUnique({ where: { id: params.id } });
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const body = await req.json();
  const parsed = attachDeliverableSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });
  }

  // Get current max version
  const latest = await prisma.deliverable.findFirst({
    where: { projectId: params.id },
    orderBy: { version: "desc" },
  });
  const nextVersion = (latest?.version ?? 0) + 1;

  // Mark all previous as not current
  await prisma.deliverable.updateMany({
    where: { projectId: params.id },
    data: { isCurrent: false },
  });

  const deliverable = await prisma.deliverable.create({
    data: {
      projectId: params.id,
      version: nextVersion,
      label: parsed.data.label,
      videoUrl: parsed.data.videoUrl,
      isCurrent: true,
      uploadedById: session.user.id,
    },
  });

  // Auto-advance to client_review when deliverable is attached
  if (project.status !== "client_review" && project.status !== "completed") {
    await prisma.project.update({
      where: { id: params.id },
      data: { status: "client_review" },
    });
  }

  return NextResponse.json(deliverable, { status: 201 });
}
