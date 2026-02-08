import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const mode = String(body.mode ?? "");
    const difficulty = String(body.difficulty ?? "");
    const questions = Number(body.questions ?? 10);
    const score = Number(body.score ?? 0);
    const rankLabel = String(body.rankLabel ?? "");

    if (!mode || !difficulty || !rankLabel) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    if (!Number.isFinite(questions) || questions <= 0 || questions > 100) {
      return NextResponse.json({ error: "Invalid questions" }, { status: 400 });
    }

    if (!Number.isFinite(score) || score < 0 || score > 100) {
      return NextResponse.json({ error: "Invalid score" }, { status: 400 });
    }

    const created = await prisma.session.create({
      data: { mode, difficulty, questions, score, rankLabel },
      select: { id: true },
    });

    return NextResponse.json({ ok: true, id: created.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
