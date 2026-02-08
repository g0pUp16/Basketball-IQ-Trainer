import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const top = await prisma.session.findMany({
      orderBy: [{ score: "desc" }, { createdAt: "desc" }],
      take: 10,
      select: {
        id: true,
        score: true,
        rankLabel: true,
        mode: true,
        difficulty: true,
        questions: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ top });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
