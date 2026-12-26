import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const createRoomSchema = z.object({
  gameSlug: z.string().trim().min(2).max(48),
  name: z.string().trim().min(2).max(64),
  visibility: z.enum(["PUBLIC", "FRIENDS", "PRIVATE"]).default("PRIVATE"),
  maxPlayers: z.number().int().min(2).max(16).default(8)
});

function roomCode() {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = randomBytes(8);
  return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join("");
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const gameSlug = new URL(request.url).searchParams.get("game");
  const rooms = await prisma.gameRoom.findMany({
    where: {
      visibility: "PUBLIC",
      status: "WAITING",
      ...(gameSlug ? { game: { slug: gameSlug } } : {})
    },
    include: {
      game: { select: { slug: true, name: true } },
      host: { select: { username: true, displayName: true, avatarUrl: true } },
      members: { where: { leftAt: null }, select: { id: true } }
    },
    orderBy: { createdAt: "desc" },
    take: 30
  });
  return NextResponse.json({ rooms: rooms.map(({ members, ...room }) => ({ ...room, memberCount: members.length })) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!(await checkRateLimit(`room-create:${user.id}`, 10, 3600))) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }
  const parsed = createRoomSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten().fieldErrors }, { status: 400 });

  const game = await prisma.game.findUnique({ where: { slug: parsed.data.gameSlug } });
  if (!game || !game.isActive) return NextResponse.json({ error: "GAME_UNAVAILABLE" }, { status: 404 });
  if (parsed.data.maxPlayers > game.maxPlayers) return NextResponse.json({ error: "PLAYER_LIMIT_EXCEEDED" }, { status: 400 });

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const room = await prisma.gameRoom.create({
        data: {
          code: roomCode(),
          name: parsed.data.name,
          gameId: game.id,
          hostId: user.id,
          visibility: parsed.data.visibility,
          maxPlayers: parsed.data.maxPlayers,
          members: { create: { userId: user.id, role: "HOST", isReady: true } }
        },
        select: { id: true, code: true, name: true, visibility: true, status: true, maxPlayers: true, createdAt: true }
      });
      return NextResponse.json({ room }, { status: 201 });
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
  return NextResponse.json({ error: "ROOM_CREATION_FAILED" }, { status: 500 });
}