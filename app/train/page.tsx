"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { KIDDIE_POOL, PRO_POOL, type Scenario } from "@/lib/scenarios";
import { applyChoice, applyHardFail, type StepResult } from "@/lib/engine";

type Difficulty = "10s" | "6s" | "3s";
type Mode = "kiddie" | "pro";

type Prefs = {
  coachMode: boolean;
  difficulty: Difficulty;
  mode: Mode;
  questions: number;
};

type LeaderboardRow = {
  id: string;
  score: number;
  rankLabel: string;
  mode: string;
  difficulty: string;
  questions: number;
  createdAt: string;
};

const STORAGE_KEY = "biq_prefs";

const DIFFICULTY_TO_MS: Record<Difficulty, number> = {
  "10s": 10000,
  "6s": 6000,
  "3s": 3000
};

// Hard fail when overtime penalty reaches this value.
// Penalty is -2 per 5 seconds overtime; 10 means hard fail at 25s overtime.
const HARD_FAIL_PENALTY = 10;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function overtimePenaltyFromMsLeft(msLeft: number): number {
  if (msLeft >= 0) return 0;
  const overtimeMs = -msLeft;
  const steps = Math.floor(overtimeMs / 5000);
  return steps * 2;
}

function rankFromScore(score: number) {
  if (score >= 90) return { label: "NBA level", note: "Elite reads + speed. You’re making pro decisions." };
  if (score >= 75) return { label: "High-level college / pro-ready", note: "Strong. Reads are consistent under pressure." };
  if (score >= 60) return { label: "Varsity level", note: "Solid decision maker. Keep sharpening speed + nuance." };
  if (score >= 45) return { label: "High school JV level", note: "Some good reads, but consistency/speed needs work." };
  if (score >= 30) return { label: "Beginner organized ball", note: "Learning the right reads—keep repping." };
  return { label: "New hooper", note: "Totally fine—start with Kiddie + 10s clock and build up." };
}

export default function TrainPage() {
  const router = useRouter();

  // Prefs
  const [prefs, setPrefs] = useState<Prefs>({
    coachMode: true,
    difficulty: "10s",
    mode: "kiddie",
    questions: 10
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as Partial<Prefs>;

      setPrefs({
        coachMode: typeof p.coachMode === "boolean" ? p.coachMode : true,
        difficulty: p.difficulty === "10s" || p.difficulty === "6s" || p.difficulty === "3s" ? p.difficulty : "10s",
        mode: p.mode === "kiddie" || p.mode === "pro" ? p.mode : "kiddie",
        questions: typeof p.questions === "number" ? Math.min(20, Math.max(5, Math.floor(p.questions))) : 10
      });
    } catch {
      // ignore
    }
  }, []);

  const timeLimitMs = DIFFICULTY_TO_MS[prefs.difficulty];

  // Session list (no repeats)
  const [session, setSession] = useState<Scenario[]>([]);
  const [index, setIndex] = useState(0);

  // Lock state: when you pick OR hard fail, freeze + show coach, then user presses Next
  const [locked, setLocked] = useState(false);

  // Timer + results
  const [msLeft, setMsLeft] = useState<number>(timeLimitMs);
  const [results, setResults] = useState<StepResult[]>([]);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [lastReview, setLastReview] = useState<StepResult | null>(null);

  // Leaderboard (for final screen)
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  // Prevent saving twice for the same completed run
  const savedThisRunRef = useRef(false);

  // Create / refresh session when mode/questions change
  useEffect(() => {
    const pool = prefs.mode === "kiddie" ? KIDDIE_POOL : PRO_POOL;
    const needed = Math.min(prefs.questions, pool.length);
    const chosen = shuffle(pool).slice(0, needed);

    setSession(chosen);
    setIndex(0);
    setResults([]);
    setLastFeedback(null);
    setLastReview(null);
    setLocked(false);

    setLeaderboard([]);
    setSaveStatus("idle");
    savedThisRunRef.current = false;
  }, [prefs.mode, prefs.questions]);

  const scenario = session[index];
  const doneSession = session.length > 0 && index >= session.length;
  const node = useMemo(() => scenario?.nodes["n1"], [scenario]);

  // Derived scoring
  const totalScore = results.reduce((sum, r) => sum + r.score, 0);
  const maxScore = session.length * 10;
  const normalized = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  const rank = rankFromScore(normalized);

  const tendencies = results.reduce(
    (acc, r) => {
      acc[r.tag] += 1;
      return acc;
    },
    { shot: 0, drive: 0, pass: 0, other: 0 }
  );

  // Timer per question: do NOT run if locked or session is done
  useEffect(() => {
    if (!scenario || doneSession || locked) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    setLastFeedback(null);
    setLastReview(null);
    setMsLeft(timeLimitMs);

    startTimeRef.current = Date.now();

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const nextMsLeft = timeLimitMs - elapsed; // can go negative
      setMsLeft(nextMsLeft);

      // Hard fail check
      const penalty = overtimePenaltyFromMsLeft(nextMsLeft);
      if (penalty >= HARD_FAIL_PENALTY) {
        // stop timer and hard fail
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }

        const timeUsed = Date.now() - startTimeRef.current;
        const result = applyHardFail(scenario, timeUsed, timeLimitMs);

        setResults((r) => [...r, result]);
        setLastReview(result);
        setLastFeedback(`HARD FAIL (0) — ${result.feedback} | Time: ${(result.timeMs / 1000).toFixed(1)}s`);

        setLocked(true);
      }
    }, 50);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [index, scenario?.id, doneSession, locked, timeLimitMs, scenario]);

  function pick(choiceId: string) {
    if (!scenario || !node || locked) return;

    // Stop timer immediately on selection
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const timeUsed = Date.now() - startTimeRef.current;
    const result = applyChoice(scenario, choiceId, timeUsed, timeLimitMs);

    setResults((r) => [...r, result]);
    setLastReview(result);
    setLastFeedback(
      `${result.grade.toUpperCase()} (+${result.score}) — ${result.feedback} | Time: ${(result.timeMs / 1000).toFixed(1)}s`
    );

    setLocked(true);
  }

  function nextQuestion() {
    setLocked(false);
    setIndex((i) => i + 1);
  }

  function restartSession() {
    const pool = prefs.mode === "kiddie" ? KIDDIE_POOL : PRO_POOL;
    const needed = Math.min(prefs.questions, pool.length);
    const chosen = shuffle(pool).slice(0, needed);

    setSession(chosen);
    setIndex(0);
    setResults([]);
    setLastFeedback(null);
    setLastReview(null);
    setLocked(false);

    setLeaderboard([]);
    setSaveStatus("idle");
    savedThisRunRef.current = false;
  }

  // Save session + fetch leaderboard once when the session completes
  useEffect(() => {
    if (!doneSession) return;
    if (savedThisRunRef.current) return;

    savedThisRunRef.current = true;
    setSaveStatus("saving");

    let cancelled = false;

    async function saveThenLoad() {
      try {
        // Save run
        const saveRes = await fetch("/api/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: prefs.mode,
            difficulty: prefs.difficulty,
            questions: session.length,
            score: normalized,
            rankLabel: rank.label
          })
        });

        if (!saveRes.ok) throw new Error("Save failed");

        // Load leaderboard
        const lbRes = await fetch("/api/leaderboard");
        const lbData = await lbRes.json();

        if (!cancelled) {
          setLeaderboard(Array.isArray(lbData?.top) ? lbData.top : []);
          setSaveStatus("saved");
        }
      } catch {
        if (!cancelled) setSaveStatus("error");
      }
    }

    saveThenLoad();

    return () => {
      cancelled = true;
    };
  }, [doneSession, normalized, prefs.mode, prefs.difficulty, rank.label, session.length]);

  const timerText =
    msLeft >= 0 ? `${(msLeft / 1000).toFixed(1)}s left` : `${(-msLeft / 1000).toFixed(1)}s overtime`;

  const livePenalty = overtimePenaltyFromMsLeft(msLeft);

  if (!session.length) {
    return (
      <main style={{ padding: 24, maxWidth: 900 }}>
        <button
          onClick={() => router.push("/")}
          style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ccc", cursor: "pointer" }}
        >
          ← Home
        </button>
        <p style={{ marginTop: 18 }}>Loading session…</p>
      </main>
    );
  }

  if (doneSession) {
    return (
      <main style={{ padding: 24, maxWidth: 900 }}>
        <button
          onClick={() => router.push("/")}
          style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ccc", cursor: "pointer" }}
        >
          ← Home
        </button>

        <div style={{ marginTop: 16, padding: 16, border: "1px solid #ddd", borderRadius: 12 }}>
          <h1 style={{ fontSize: 28, fontWeight: 900 }}>Final Results</h1>

          <p style={{ marginTop: 8 }}>
            <strong>Mode:</strong> {prefs.mode} · <strong>Clock:</strong> {prefs.difficulty} ·{" "}
            <strong>Questions:</strong> {session.length}
          </p>

          <p style={{ marginTop: 10, fontSize: 18 }}>
            <strong>Score:</strong> {normalized}/100
          </p>

          <p style={{ marginTop: 10 }}>
            <strong>Ranking:</strong> {rank.label}
            <br />
            <span style={{ opacity: 0.85 }}>{rank.note}</span>
          </p>

          <p style={{ marginTop: 12 }}>
            <strong>Tendencies:</strong> Shot {tendencies.shot} · Drive {tendencies.drive} · Pass {tendencies.pass} ·
            Other {tendencies.other}
          </p>

          <div style={{ marginTop: 12, padding: 12, border: "1px solid #eee", borderRadius: 12 }}>
            <div style={{ fontWeight: 900 }}>
              Database save:{" "}
              {saveStatus === "idle"
                ? "—"
                : saveStatus === "saving"
                ? "Saving…"
                : saveStatus === "saved"
                ? "Saved ✅"
                : "Error (still playable) ⚠️"}
            </div>
          </div>

          <div style={{ marginTop: 14, padding: 14, border: "1px solid #eee", borderRadius: 12 }}>
            <div style={{ fontWeight: 900, marginBottom: 8 }}>Leaderboard (Top 10)</div>

            {leaderboard.length === 0 ? (
              <div style={{ opacity: 0.75 }}>
                {saveStatus === "saving" ? "Loading…" : "No scores yet (or DB save failed)."}
              </div>
            ) : (
              <ol style={{ marginTop: 6, lineHeight: 1.7 }}>
                {leaderboard.map((s) => (
                  <li key={s.id}>
                    <strong>{s.score}/100</strong> — {s.rankLabel} · {s.mode} · {s.difficulty}
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              onClick={restartSession}
              style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #ccc", cursor: "pointer" }}
            >
              Run another session
            </button>
          </div>

          <details style={{ marginTop: 14 }}>
            <summary style={{ cursor: "pointer", fontWeight: 800 }}>See answers</summary>
            <ul style={{ marginTop: 10, lineHeight: 1.65 }}>
              {results.map((r, idx) => (
                <li key={idx}>
                  <strong>{r.scenarioTitle}</strong> — {r.label} (+{r.score}) — {(r.timeMs / 1000).toFixed(1)}s
                  {r.isHardFail ? " (HARD FAIL)" : ""}
                </li>
              ))}
            </ul>
          </details>
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: 24, maxWidth: 900 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <button
          onClick={() => router.push("/")}
          style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ccc", cursor: "pointer" }}
        >
          ← Home
        </button>

        <div style={{ fontWeight: 900 }}>
          Question {index + 1}/{session.length}
        </div>

        <div style={{ opacity: 0.75 }}>
          Mode: {prefs.mode} · Clock: {prefs.difficulty}
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <strong>Timer:</strong> <span style={{ fontWeight: msLeft < 0 ? 900 : 600 }}>{timerText}</span>

        {msLeft < 0 && (
          <span style={{ marginLeft: 12, color: "#b00020", fontWeight: 800 }}>
            Overtime penalty now: −{livePenalty} (hard fail at −{HARD_FAIL_PENALTY})
          </span>
        )}
      </div>

      <div style={{ marginTop: 16, padding: 16, border: "1px solid #ddd", borderRadius: 12 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "baseline" }}>
          <h1 style={{ fontSize: 24, fontWeight: 900 }}>{scenario.title}</h1>
          <span style={{ opacity: 0.7 }}>({scenario.id})</span>
          <span style={{ opacity: 0.7 }}>difficulty {scenario.difficulty}/3</span>
        </div>

        <div style={{ marginTop: 10 }}>{node?.prompt}</div>
      </div>

      {!locked && (
        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          {node?.choices.map((c) => (
            <button
              key={c.id}
              onClick={() => pick(c.id)}
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                border: "1px solid #ccc",
                cursor: "pointer",
                textAlign: "left"
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {lastFeedback && (
        <div style={{ marginTop: 14, padding: 12, borderRadius: 12, border: "1px solid #eee" }}>
          {lastFeedback}
        </div>
      )}

      {prefs.coachMode && lastReview ? (
        <div style={{ marginTop: 12, padding: 14, borderRadius: 12, border: "1px solid #ddd" }}>
          <div style={{ fontWeight: 900, marginBottom: 8 }}>Coach Mode</div>

          <div style={{ marginBottom: 10 }}>
            <div style={{ fontWeight: 800 }}>Your result:</div>
            <div style={{ marginTop: 4 }}>
              <strong>{lastReview.label}</strong> — {lastReview.coach}
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 800 }}>Optimal read:</div>
            <div style={{ marginTop: 4 }}>
              <strong>{lastReview.bestChoiceLabel}</strong> — {lastReview.bestChoiceCoach}
            </div>
          </div>
        </div>
      ) : null}

      {locked && (
        <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
          <button
            onClick={nextQuestion}
            style={{
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid #111",
              background: "#111",
              color: "white",
              cursor: "pointer"
            }}
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
}
