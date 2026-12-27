import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const games = await prisma.game.findMany({
    where: { isActive: true },
    select: { slug: true, name: true, description: true, minPlayers: true, maxPlayers: true },
    orderBy: { name: "asc" }
  });
  return NextResponse.json({ games });
}
