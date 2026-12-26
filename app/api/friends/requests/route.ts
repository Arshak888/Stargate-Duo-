import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const requestSchema = z.object({ username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/) });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const requests = await prisma.friendRequest.findMany({
    where: { receiverId: user.id, status: "PENDING" },
    include: { sender: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } } },
    orderBy: { createdAt: "desc" },
    take: 50
  });
  return NextResponse.json({ requests });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!(await checkRateLimit(`friend-request:${user.id}`, 20, 3600))) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const target = await prisma.user.findUnique({ where: { username: parsed.data.username.toLowerCase() }, select: { id: true } });
  if (!target) return NextResponse.json({ error: "USER_NOT_FOUND" }, { status: 404 });
  if (target.id === user.id) return NextResponse.json({ error: "CANNOT_ADD_SELF" }, { status: 400 });

  const [friendship, outgoing, incoming] = await Promise.all([
    prisma.friendship.findFirst({ where: { OR: [{ userAId: user.id, userBId: target.id }, { userAId: target.id, userBId: user.id }] } }),
    prisma.friendRequest.findUnique({ where: { senderId_receiverId: { senderId: user.id, receiverId: target.id } } }),
    prisma.friendRequest.findUnique({ where: { senderId_receiverId: { senderId: target.id, receiverId: user.id } } })
  ]);
  if (friendship) return NextResponse.json({ error: "ALREADY_FRIENDS" }, { status: 409 });
  if (outgoing?.status === "PENDING") return NextResponse.json({ error: "REQUEST_ALREADY_SENT" }, { status: 409 });
  if (incoming?.status === "PENDING") return NextResponse.json({ error: "INCOMING_REQUEST_EXISTS" }, { status: 409 });

  const created = await prisma.friendRequest.upsert({
    where: { senderId_receiverId: { senderId: user.id, receiverId: target.id } },
    create: { senderId: user.id, receiverId: target.id },
    update: { status: "PENDING", updatedAt: new Date() }
  });
  return NextResponse.json({ request: { id: created.id, status: created.status } }, { status: 201 });
}