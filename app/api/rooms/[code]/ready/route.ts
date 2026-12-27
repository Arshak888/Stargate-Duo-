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
  const room = await prisma.gameRoom.findUnique({
    where: { code: code.toUpperCase() },
    include: { game: { select: { minPlayers: true } } }
  });
  if (!room || room.status !== "WAITING") return NextResponse.json({ error: "ROOM_UNAVAILABLE" }, { status: 404 });

  try {
    const result = await prisma.$transaction(async tx => {
      const member = await tx.roomMember.findFirst({
        where: { roomId: room.id, userId: user.id, leftAt: null },
        select: { id: true }
      });
      if (!member) throw new Error("NOT_A_MEMBER");

      await tx.roomMember.update({ where: { id: member.id }, data: { isReady: parsed.data.isReady } });
      const active = await tx.roomMember.findMany({
        where: { roomId: room.id, leftAt: null, role: { not: "SPECTATOR" } },
        select: { isReady: true }
      });
      const readyCount = active.filter(item => item.isReady).length;
      const canStart = active.length >= room.game.minPlayers && readyCount === active.length;
      if (canStart) {
        await tx.gameRoom.updateMany({
          where: { id: room.id, status: "WAITING" },
          data: { status: "PLAYING" }
        });
      }
      return { isReady: parsed.data.isReady, readyCount, playerCount: active.length, started: canStart };
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_A_MEMBER") {
      return NextResponse.json({ error: "NOT_A_MEMBER" }, { status: 403 });
    }
    throw error;
  }
}
