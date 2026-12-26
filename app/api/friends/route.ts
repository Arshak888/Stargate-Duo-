import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const relations = await prisma.friendship.findMany({
    where: { OR: [{ userAId: user.id }, { userBId: user.id }] },
    include: {
      userA: { select: { id: true, username: true, displayName: true, avatarUrl: true, status: true, level: true } },
      userB: { select: { id: true, username: true, displayName: true, avatarUrl: true, status: true, level: true } }
    },
    orderBy: { createdAt: "desc" },
    take: 100
  });

  const friends = relations.map(({ userA, userB, createdAt }) => ({
    ...(userA.id === user.id ? userB : userA),
    friendsSince: createdAt
  }));
  return NextResponse.json({ friends });
}
