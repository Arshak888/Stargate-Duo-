import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { createSession, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, requestAddress } from "@/lib/rate-limit";

const registrationSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/, "Username can contain letters, numbers and underscores only."),
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(10).max(128),
  displayName: z.string().trim().min(2).max(40).optional(),
  locale: z.enum(["en", "fa"]).default("en")
});

export async function POST(request: Request) {
  if (!(await checkRateLimit(`register:${requestAddress(request)}`, 5, 900))) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }
  const parsed = registrationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const input = parsed.data;
  try {
    const user = await prisma.user.create({
      data: {
        username: input.username.toLowerCase(),
        email: input.email,
        passwordHash: await hashPassword(input.password),
        displayName: input.displayName || input.username,
        locale: input.locale
      },
      select: { id: true, username: true, email: true, displayName: true, locale: true, createdAt: true }
    });
    await createSession(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "ACCOUNT_ALREADY_EXISTS", message: "Username or email is already in use." }, { status: 409 });
    }
    return NextResponse.json({ error: "REGISTRATION_FAILED" }, { status: 500 });
  }
}