import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ isReady: z.boolean() });

export async function PATCH(request: Request, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const { code } = await context.params;
  const room = await prisma.gameRoom.findUnique({ where: { code: code.toUpperCase() }, select: { id: true, status: true, hostId: true } });
  if (!room || room.status !== "WAITING") return NextResponse.json({ error: "ROOM_UNAVAILABLE" }, { status: 404 });
  const member = await prisma.roomMember.findFirst({ where: { roomId: room.id, userId: user.id, leftAt: null } });
  if (!member) return NextResponse.json({ error: "NOT_A_MEMBER" }, { status: 403 });
  const updated = await prisma.roomMember.update({ where: { id: member.id }, data: { isReady: parsed.data.isReady }, select: { isReady: true } });
  return NextResponse.json({ success: true, isReady: updated.isReady });
}
