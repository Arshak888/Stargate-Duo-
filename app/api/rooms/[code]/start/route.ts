import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_request: Request, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { code } = await context.params;
  const room = await prisma.gameRoom.findUnique({
    where: { code: code.toUpperCase() },
    include: { game: { select: { minPlayers: true } }, members: { where: { leftAt: null, role: { not: "SPECTATOR" } }, select: { userId: true, isReady: true } } }
  });
  if (!room || room.status !== "WAITING") return NextResponse.json({ error: "ROOM_UNAVAILABLE" }, { status: 404 });
  if (room.hostId !== user.id) return NextResponse.json({ error: "HOST_ONLY" }, { status: 403 });
  if (room.members.length < room.game.minPlayers) return NextResponse.json({ error: "NOT_ENOUGH_PLAYERS" }, { status: 409 });
  if (room.members.some(member => !member.isReady)) return NextResponse.json({ error: "PLAYERS_NOT_READY" }, { status: 409 });
  const updated = await prisma.gameRoom.updateMany({ where: { id: room.id, hostId: user.id, status: "WAITING" }, data: { status: "PLAYING" } });
  if (!updated.count) return NextResponse.json({ error: "ROOM_UNAVAILABLE" }, { status: 409 });
  return NextResponse.json({ success: true, status: "PLAYING" });
}
