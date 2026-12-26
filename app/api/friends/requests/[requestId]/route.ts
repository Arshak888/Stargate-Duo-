import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const actionSchema = z.object({ action: z.enum(["accept", "decline"]) });

export async function PATCH(request: Request, context: { params: Promise<{ requestId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { requestId } = await context.params;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const pending = await prisma.friendRequest.findFirst({
    where: { id: requestId, receiverId: user.id, status: "PENDING" },
    select: { id: true, senderId: true, receiverId: true }
  });
  if (!pending) return NextResponse.json({ error: "REQUEST_NOT_FOUND" }, { status: 404 });

  if (parsed.data.action === "decline") {
    await prisma.friendRequest.update({ where: { id: pending.id }, data: { status: "DECLINED" } });
    return NextResponse.json({ ok: true, status: "DECLINED" });
  }

  const [userAId, userBId] = [pending.senderId, pending.receiverId].sort();
  try {
    await prisma.$transaction(async tx => {
      const updated = await tx.friendRequest.updateMany({
        where: { id: pending.id, receiverId: user.id, status: "PENDING" },
        data: { status: "ACCEPTED" }
      });
      if (updated.count !== 1) throw new Error("REQUEST_ALREADY_HANDLED");
      await tx.friendship.create({ data: { userAId, userBId } });
    });
    return NextResponse.json({ ok: true, status: "ACCEPTED" });
  } catch {
    return NextResponse.json({ error: "REQUEST_ALREADY_HANDLED" }, { status: 409 });
  }
}