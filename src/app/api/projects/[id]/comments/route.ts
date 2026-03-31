import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createCommentSchema } from "@/lib/validations";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Verify project access
  const project = await prisma.project.findFirst({
    where: {
      id: params.id,
      ...(session.user.role === "client" ? { clientId: session.user.clientId } : {}),
    },
  });
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  // Clients cannot submit internal comments
  if (session.user.role === "client" && project.status === "completed") {
    return NextResponse.json({ error: "Project is completed — no further comments" }, { status: 422 });
  }

  const body = await req.json();
  const parsed = createCommentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });
  }

  const isInternal = session.user.role === "admin" ? (parsed.data.isInternal ?? false) : false;

  const comment = await prisma.comment.create({
    data: {
      projectId: params.id,
      deliverableId: parsed.data.deliverableId ?? null,
      userId: session.user.id,
      body: parsed.data.body,
      isInternal,
    },
    include: {
      user: { select: { id: true, name: true, role: true } },
    },
  });

  return NextResponse.json(comment, { status: 201 });
}
