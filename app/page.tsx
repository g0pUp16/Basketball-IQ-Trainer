"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Difficulty = "10s" | "6s" | "3s";
type Mode = "kiddie" | "pro";

type Prefs = {
  coachMode: boolean;
  difficulty: Difficulty;
  mode: Mode;
  questions: number; // default 10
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

const DEFAULT_PREFS: Prefs = {
  coachMode: true,
  difficulty: "10s",
  mode: "kiddie",
  questions: 10
};

export default function HomePage() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);

  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [lbStatus, setLbStatus] = useState<"idle" | "loading" | "loaded" | "error">("idle");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Prefs>;

      setPrefs({
        coachMode: typeof parsed.coachMode === "boolean" ? parsed.coachMode : DEFAULT_PREFS.coachMode,
        difficulty:
          parsed.difficulty === "10s" || parsed.difficulty === "6s" || parsed.difficulty === "3s"
            ? parsed.difficulty
            : DEFAULT_PREFS.difficulty,
        mode: parsed.mode === "kiddie" || parsed.mode === "pro" ? parsed.mode : DEFAULT_PREFS.mode,
        questions:
          typeof parsed.questions === "number" && parsed.questions >= 5 && parsed.questions <= 20
            ? Math.floor(parsed.questions)
            : DEFAULT_PREFS.questions
      });
    } catch {
      // ignore
    }
  }, []);

  function save(next: Prefs) {
    setPrefs(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  async function loadLeaderboard() {
    try {
      setLbStatus("loading");
      const res = await fetch("/api/leaderboard");
      const data = await res.json();
      setLeaderboard(Array.isArray(data?.top) ? data.top : []);
      setLbStatus("loaded");
    } catch {
      setLbStatus("error");
    }
  }

  useEffect(() => {
    loadLeaderboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main style={{ padding: 28, maxWidth: 920 }}>
      <h1 style={{ fontSize: 34, fontWeight: 900 }}>Basketball IQ Trainer</h1>
      <p style={{ marginTop: 10, opacity: 0.8 }}>
        10 quick reads. Score out of 100. Saves to a DB via API routes.
      </p>

      <div style={{ marginTop: 18, padding: 16, border: "1px solid #ddd", borderRadius: 12 }}>
        <h2 style={{ fontSize: 18, fontWeight: 900 }}>Start Options</h2>

        <div style={{ marginTop: 12, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            Mode:
            <select
              value={prefs.mode}
              onChange={(e) => save({ ...prefs, mode: e.target.value as Mode })}
              style={{ padding: "6px 8px", borderRadius: 10, border: "1px solid #ccc" }}
            >
              <option value="kiddie">Kiddie (easier)</option>
              <option value="pro">Pro (harder)</option>
            </select>
          </label>

          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            Difficulty:
            <select
              value={prefs.difficulty}
              onChange={(e) => save({ ...prefs, difficulty: e.target.value as Difficulty })}
              style={{ padding: "6px 8px", borderRadius: 10, border: "1px solid #ccc" }}
            >
              <option value="10s">10s</option>
              <option value="6s">6s</option>
              <option value="3s">3s</option>
            </select>
          </label>

          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={prefs.coachMode}
              onChange={(e) => save({ ...prefs, coachMode: e.target.checked })}
            />
            Coach Mode (show optimal read + why)
          </label>

          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            Questions:
            <select
              value={prefs.questions}
              onChange={(e) => save({ ...prefs, questions: Number(e.target.value) })}
              style={{ padding: "6px 8px", borderRadius: 10, border: "1px solid #ccc" }}
            >
              <option value={10}>10 (recommended)</option>
              <option value={5}>5</option>
              <option value={15}>15</option>
              <option value={20}>20</option>
            </select>
          </label>
        </div>

        <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            onClick={() => router.push("/train")}
            style={{
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid #111",
              background: "#111",
              color: "white",
              cursor: "pointer"
            }}
          >
            Start Training
          </button>

          <button
            onClick={() => save(DEFAULT_PREFS)}
            style={{
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid #ccc",
              background: "transparent",
              cursor: "pointer"
            }}
          >
            Reset Defaults
          </button>

          <button
            onClick={loadLeaderboard}
            style={{
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid #ccc",
              background: "transparent",
              cursor: "pointer"
            }}
          >
            Refresh Leaderboard
          </button>
        </div>
      </div>

      <div style={{ marginTop: 18, padding: 16, border: "1px solid #eee", borderRadius: 12 }}>
        <h2 style={{ fontSize: 18, fontWeight: 900 }}>Ranking Examples</h2>
        <ul style={{ marginTop: 8, lineHeight: 1.65 }}>
          <li>
            <strong>90–100</strong>: NBA level
          </li>
          <li>
            <strong>75–89</strong>: High-level college / pro-ready
          </li>
          <li>
            <strong>60–74</strong>: Varsity level
          </li>
          <li>
            <strong>45–59</strong>: High school JV level
          </li>
          <li>
            <strong>30–44</strong>: Beginner organized ball
          </li>
          <li>
            <strong>&lt;30</strong>: New hooper
          </li>
        </ul>
      </div>

      <div style={{ marginTop: 18, padding: 16, border: "1px solid #ddd", borderRadius: 12 }}>
        <h2 style={{ fontSize: 18, fontWeight: 900 }}>Leaderboard (Top 10)</h2>

        <div style={{ marginTop: 8, opacity: 0.8 }}>
          Status:{" "}
          {lbStatus === "idle"
            ? "—"
            : lbStatus === "loading"
            ? "Loading…"
            : lbStatus === "loaded"
            ? "Loaded ✅"
            : "Error ⚠️"}
        </div>

        {leaderboard.length === 0 ? (
          <div style={{ marginTop: 10, opacity: 0.75 }}>
            {lbStatus === "loading" ? "Loading…" : "No sessions saved yet. Finish a run to populate this."}
          </div>
        ) : (
          <ol style={{ marginTop: 10, lineHeight: 1.75 }}>
            {leaderboard.map((s) => (
              <li key={s.id}>
                <strong>{s.score}/100</strong> — {s.rankLabel} · {s.mode} · {s.difficulty}
              </li>
            ))}
          </ol>
        )}
      </div>
    </main>
  );
}
