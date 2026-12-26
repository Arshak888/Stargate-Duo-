import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const querySchema = z.string().trim().min(2).max(32);

export async function GET(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!(await checkRateLimit(`user-search:${currentUser.id}`, 30, 60))) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const raw = new URL(request.url).searchParams.get("q") || "";
  const parsed = querySchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ users: [] });

  const term = parsed.data;
  const users = await prisma.user.findMany({
    where: {
      id: { not: currentUser.id },
      OR: [
        { username: { contains: term, mode: "insensitive" } },
        { displayName: { contains: term, mode: "insensitive" } }
      ]
    },
    select: { id: true, username: true, displayName: true, avatarUrl: true, status: true, level: true },
    orderBy: [{ status: "asc" }, { username: "asc" }],
    take: 20
  });
  return NextResponse.json({ users });
}