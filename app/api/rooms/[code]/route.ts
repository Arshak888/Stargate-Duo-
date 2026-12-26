import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { code } = await context.params;
  const room = await prisma.gameRoom.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      game: { select: { slug: true, name: true, minPlayers: true, maxPlayers: true } },
      host: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      members: {
        where: { leftAt: null },
        include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true, status: true, level: true } } },
        orderBy: { joinedAt: "asc" }
      }
    }
  });
  if (!room) return NextResponse.json({ error: "ROOM_NOT_FOUND" }, { status: 404 });
  const isMember = room.members.some(member => member.userId === user.id);
  if (room.visibility === "PRIVATE" && !isMember) return NextResponse.json({ error: "ROOM_NOT_FOUND" }, { status: 404 });
  if (room.visibility === "FRIENDS" && !isMember) {
    const friendship = await prisma.friendship.findFirst({
      where: { OR: [{ userAId: user.id, userBId: room.hostId }, { userAId: room.hostId, userBId: user.id }] }
    });
    if (!friendship) return NextResponse.json({ error: "ROOM_NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ room, isMember });
}