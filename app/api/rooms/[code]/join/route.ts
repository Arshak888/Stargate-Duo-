import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({ inviteToken: z.string().min(20).max(200).optional() });

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!(await checkRateLimit(`room-join:${user.id}`, 30, 60))) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const { code } = await context.params;
  const room = await prisma.gameRoom.findUnique({ where: { code: code.toUpperCase() }, include: { members: { where: { leftAt: null }, select: { userId: true } } } });
  if (!room || room.status !== "WAITING") return NextResponse.json({ error: "ROOM_UNAVAILABLE" }, { status: 404 });
  const existing = room.members.some(member => member.userId === user.id);
  const inviteToken = parsed.data.inviteToken;
  const invite = inviteToken
    ? await prisma.roomInvite.findUnique({ where: { codeHash: createHash("sha256").update(inviteToken).digest("hex") } })
    : null;
  const validInvite = Boolean(invite && invite.roomId === room.id && invite.expiresAt > new Date() && !invite.acceptedAt && (!invite.recipientId || invite.recipientId === user.id));
  if (!existing && room.visibility === "PRIVATE" && !validInvite) {
    return NextResponse.json({ error: inviteToken ? "INVITE_INVALID" : "INVITE_REQUIRED" }, { status: 403 });
  }
  if (!existing && room.visibility === "FRIENDS") {
    const friendship = await prisma.friendship.findFirst({ where: { OR: [{ userAId: user.id, userBId: room.hostId }, { userAId: room.hostId, userBId: user.id }] } });
    if (!friendship && !validInvite) return NextResponse.json({ error: "FRIENDS_ONLY" }, { status: 403 });
  }
  if (inviteToken && !validInvite) return NextResponse.json({ error: "INVITE_INVALID" }, { status: 403 });
  try {
    await prisma.$transaction(async tx => {
      const current = await tx.gameRoom.findUnique({ where: { id: room.id }, select: { status: true, maxPlayers: true } });
      if (!current || current.status !== "WAITING") throw new Error("ROOM_UNAVAILABLE");
      const active = await tx.roomMember.count({ where: { roomId: room.id, leftAt: null } });
      if (!existing && active >= current.maxPlayers) throw new Error("ROOM_FULL");
      await tx.roomMember.upsert({
        where: { roomId_userId: { roomId: room.id, userId: user.id } },
        create: { roomId: room.id, userId: user.id, role: "PLAYER" },
        update: { leftAt: null, isReady: false, role: "PLAYER", joinedAt: new Date() }
      });
      if (parsed.data.inviteToken) {
        const accepted = await tx.roomInvite.updateMany({
          where: { codeHash: createHash("sha256").update(parsed.data.inviteToken).digest("hex"), roomId: room.id, acceptedAt: null, expiresAt: { gt: new Date() } },
          data: { acceptedAt: new Date() }
        });
        if (accepted.count !== 1) throw new Error("INVITE_INVALID");
      }
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ success: true, roomCode: room.code });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "ROOM_FULL") return NextResponse.json({ error: message }, { status: 409 });
    if (message === "ROOM_UNAVAILABLE") return NextResponse.json({ error: message }, { status: 409 });
    if (message === "INVITE_INVALID") return NextResponse.json({ error: message }, { status: 403 });
    throw error;
  }
}
