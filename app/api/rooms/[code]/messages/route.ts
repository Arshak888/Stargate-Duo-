import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const messageSchema = z.object({ body: z.string().trim().min(1).max(2000) });

async function getRoomMember(code: string, userId: string) {
  const room = await prisma.gameRoom.findUnique({ where: { code: code.toUpperCase() }, select: { id: true } });
  if (!room) return null;
  const member = await prisma.roomMember.findFirst({ where: { roomId: room.id, userId, leftAt: null }, select: { id: true } });
  return member ? room : null;
}

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { code } = await context.params;
  const room = await getRoomMember(code, user.id);
  if (!room) return NextResponse.json({ error: "NOT_A_MEMBER" }, { status: 403 });
  const messages = await prisma.chatMessage.findMany({
    where: { roomId: room.id },
    include: { sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    orderBy: { createdAt: "desc" },
    take: 50
  });
  return NextResponse.json({ messages: messages.reverse() });
}

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!(await checkRateLimit(`room-chat:${user.id}`, 30, 60))) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_MESSAGE" }, { status: 400 });
  const { code } = await context.params;
  const room = await getRoomMember(code, user.id);
  if (!room) return NextResponse.json({ error: "NOT_A_MEMBER" }, { status: 403 });
  const message = await prisma.chatMessage.create({
    data: { roomId: room.id, senderId: user.id, body: parsed.data.body },
    include: { sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } } }
  });
  return NextResponse.json({ message }, { status: 201 });
}
