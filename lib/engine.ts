import type { Scenario } from "@/lib/scenarios";

export type StepResult = {
  scenarioId: string;
  scenarioTitle: string;

  choiceId: string;
  label: string;
  grade: "good" | "ok" | "bad";

  score: number;
  feedback: string;
  coach: string;

  timeMs: number;
  tag: "shot" | "drive" | "pass" | "other";

  timeLimitMs: number;

  bestChoiceLabel: string;
  bestChoiceCoach: string;

  // new flags
  isHardFail: boolean;
};

function computeBestChoice(scenario: Scenario) {
  const node = scenario.nodes["n1"];
  const best =
    node.choices.find((c) => c.best) ??
    node.choices.reduce((bestChoice, cur) => (cur.score > bestChoice.score ? cur : bestChoice), node.choices[0]);
  return best;
}

function computeTimePenalty(timeMs: number, timeLimitMs: number) {
  // Overtime penalty: after timeLimitMs, lose 2 points every 5 seconds over
  const overtimeMs = Math.max(0, timeMs - timeLimitMs);
  const overtimeSteps = Math.floor(overtimeMs / 5000);
  const timePenalty = overtimeSteps * 2;
  return { overtimeMs, overtimeSteps, timePenalty };
}

export function applyChoice(
  scenario: Scenario,
  choiceId: string,
  timeMs: number,
  timeLimitMs: number
): StepResult {
  const node = scenario.nodes["n1"];
  const choice = node.choices.find((c) => c.id === choiceId);
  if (!choice) throw new Error("Invalid choice");

  const bestChoice = computeBestChoice(scenario);
  const { timePenalty } = computeTimePenalty(timeMs, timeLimitMs);

  const finalScore = Math.max(0, choice.score - timePenalty);

  return {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,

    choiceId,
    label: choice.label,
    grade: choice.grade,

    score: finalScore,
    feedback: choice.feedback,
    coach: choice.coach,

    timeMs,
    tag: choice.tag,

    timeLimitMs,

    bestChoiceLabel: bestChoice?.label ?? "N/A",
    bestChoiceCoach: bestChoice?.coach ?? "",

    isHardFail: false
  };
}

export function applyHardFail(
  scenario: Scenario,
  timeMs: number,
  timeLimitMs: number
): StepResult {
  const bestChoice = computeBestChoice(scenario);

  return {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,

    choiceId: "__HARD_FAIL__",
    label: "No decision (hard fail)",
    grade: "bad",

    score: 0,
    feedback: "Hard fail: you ran out of time and got zero for this rep.",
    coach:
      "You froze too long. In games, hesitation is a turnover. Make a decisive read earlier — even if it’s not perfect.",

    timeMs,
    tag: "other",

    timeLimitMs,

    bestChoiceLabel: bestChoice?.label ?? "N/A",
    bestChoiceCoach: bestChoice?.coach ?? "",

    isHardFail: true
  };
}
