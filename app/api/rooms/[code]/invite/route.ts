import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(_request: Request, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!(await checkRateLimit(`room-invite:${user.id}`, 20, 3600))) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  const { code } = await context.params;
  const room = await prisma.gameRoom.findUnique({ where: { code: code.toUpperCase() }, select: { id: true, status: true } });
  if (!room || room.status !== "WAITING") return NextResponse.json({ error: "ROOM_UNAVAILABLE" }, { status: 404 });
  const member = await prisma.roomMember.findFirst({ where: { roomId: room.id, userId: user.id, leftAt: null }, select: { id: true } });
  if (!member) return NextResponse.json({ error: "NOT_A_MEMBER" }, { status: 403 });
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await prisma.roomInvite.create({ data: { codeHash: createHash("sha256").update(token).digest("hex"), roomId: room.id, creatorId: user.id, expiresAt } });
  return NextResponse.json({ inviteToken: token, expiresAt, url: `${new URL(_request.url).origin}/rooms/${code.toUpperCase()}?invite=${token}` }, { status: 201 });
}
