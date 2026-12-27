import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_request: Request, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { code } = await context.params;
  const room = await prisma.gameRoom.findUnique({ where: { code: code.toUpperCase() }, select: { id: true, hostId: true, status: true } });
  if (!room) return NextResponse.json({ error: "ROOM_NOT_FOUND" }, { status: 404 });
  await prisma.$transaction(async tx => {
    await tx.roomMember.updateMany({ where: { roomId: room.id, userId: user.id, leftAt: null }, data: { leftAt: new Date(), isReady: false } });
    if (room.hostId === user.id) {
      const successor = await tx.roomMember.findFirst({ where: { roomId: room.id, leftAt: null }, orderBy: { joinedAt: "asc" }, select: { userId: true } });
      if (successor) {
        await tx.gameRoom.update({ where: { id: room.id }, data: { hostId: successor.userId } });
        await tx.roomMember.updateMany({ where: { roomId: room.id, userId: successor.userId, leftAt: null }, data: { role: "HOST" } });
      } else {
        await tx.gameRoom.update({ where: { id: room.id }, data: { status: "CLOSED", closedAt: new Date() } });
      }
    }
  });
  return NextResponse.json({ success: true });
}
