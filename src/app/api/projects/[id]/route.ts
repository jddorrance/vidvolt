import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getProject(id: string, clientId?: string) {
  return prisma.project.findFirst({
    where: { id, ...(clientId ? { clientId } : {}) },
    include: {
      client: { include: { package: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { id: true, name: true, email: true } },
      deliverables: { orderBy: { version: "asc" } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, name: true, role: true } } },
      },
    },
  });
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clientId = session.user.role === "client" ? session.user.clientId : undefined;
  const project = await getProject(params.id, clientId);

  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  // Filter internal comments for clients
  if (session.user.role === "client") {
    project.comments = project.comments.filter((c) => !c.isInternal);
  }

  return NextResponse.json(project);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const allowed = ["title", "adminNotes", "dueDate", "assignedToId"];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) data[key] = body[key];
  }

  const project = await prisma.project.update({
    where: { id: params.id },
    data,
  });

  return NextResponse.json(project);
}
