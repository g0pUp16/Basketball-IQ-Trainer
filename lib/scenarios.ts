export type Grade = "good" | "ok" | "bad";
export type ChoiceTag = "shot" | "drive" | "pass" | "other";

export type Choice = {
  id: string;
  label: string;
  to: string; // keep for compatibility (we end every scenario)
  grade: Grade;
  score: number; // base points (before time penalty)
  feedback: string;
  coach: string;
  tag: ChoiceTag;
  best?: boolean; // marks optimal read
};

export type Node = {
  prompt: string;
  choices: Choice[];
};

export type Scenario = {
  id: string;
  title: string;
  startNodeId: "n1";
  // 1 = easy, 2 = mid, 3 = hard
  difficulty: 1 | 2 | 3;
  // which pool(s) it belongs to
  pool: "kiddie" | "pro";
  nodes: Record<"n1" | "end", Node>;
};

// Helper to keep scenarios single-question:
function Q(s: Omit<Scenario, "startNodeId" | "nodes"> & { prompt: string; choices: Choice[] }): Scenario {
  return {
    id: s.id,
    title: s.title,
    difficulty: s.difficulty,
    pool: s.pool,
    startNodeId: "n1",
    nodes: {
      n1: { prompt: s.prompt, choices: s.choices },
      end: { prompt: "Done.", choices: [] }
    }
  };
}

/**
 * Scoring philosophy:
 * - Best choice usually 10 (sometimes 9 for “hard nuance”)
 * - OK choices 6–7
 * - Bad choices 0–3
 * Time penalty handled in engine (after timeLimit, -2 per 2s overtime).
 * With 10 questions, max ~100 points => rankings make sense.
 */

export const SCENARIOS: Scenario[] = [
  // -------------------------
  // KIDDIE (easy half, 10)
  // -------------------------

  Q({
    id: "k_closeout_001",
    title: "Easy: Hard Closeout",
    difficulty: 1,
    pool: "kiddie",
    prompt: "Wing catch. Defender sprints at you wildly with hands up. Corner is filled. What’s the simplest winning play?",
    choices: [
      {
        id: "a",
        label: "Attack the closeout (one hard dribble) then make the easy pass if help comes",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Great: closeout momentum is your advantage.",
        coach: "A wild closeout is free advantage. One hard dribble forces rotation; then you take the layup or dump to the open man.",
        tag: "drive",
        best: true
      },
      {
        id: "b",
        label: "Pump fake 3 times then reset",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You wasted the advantage and let the defense recover.",
        coach: "Closeouts are about timing. Hesitation kills the advantage and invites strips/charges.",
        tag: "other"
      },
      {
        id: "c",
        label: "Immediate deep contested 3",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Makeable if you’re elite, but you passed up a cleaner advantage.",
        coach: "If you’re a sniper it’s okay, but the higher-leverage play is attacking the closeout.",
        tag: "shot"
      }
    ]
  }),

  Q({
    id: "k_transition_2v1_001",
    title: "Easy: 2v1 Fast Break",
    difficulty: 1,
    pool: "kiddie",
    prompt: "2v1 fast break. One defender back. Teammate wide open right lane. What’s the rule?",
    choices: [
      {
        id: "a",
        label: "Force defender to commit to you, then pass for an uncontested layup",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: make them choose, then punish.",
        coach: "In 2v1, close distance first so the defender can’t play both. Then drop it off late.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Shoot a contested layup anyway",
        to: "end",
        grade: "bad",
        score: 1,
        feedback: "You gave up a guaranteed 2.",
        coach: "2v1 is a gift. Don’t turn it into a 1v1 at the rim.",
        tag: "shot"
      },
      {
        id: "c",
        label: "Throw an early pass from far away",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Can work, but early passes let the defender recover or intercept.",
        coach: "Early passes let the defender play the gap. Late pass after commit is safer.",
        tag: "pass"
      }
    ]
  }),

  Q({
    id: "k_pnr_blitz_001",
    title: "Easy: PnR Blitz",
    difficulty: 1,
    pool: "kiddie",
    prompt: "High PnR. Defense sends two at the ball (blitz). Your big is open on the short roll. Best play?",
    choices: [
      {
        id: "a",
        label: "Hit the short roll (free throw line area)",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: turns it into 4v3.",
        coach: "Blitz wants the ball out of your hands. Short roll is the pressure release that creates advantage.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Retreat dribble and reset",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You wasted the advantage.",
        coach: "Retreat lets the defense recover. Take the advantage while it exists.",
        tag: "other"
      },
      {
        id: "c",
        label: "Try a risky split between two defenders",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Only if the gap is obvious. Otherwise it’s turnover bait.",
        coach: "Splits are for sloppy blitzes. The simple pass is the repeatable solution.",
        tag: "drive"
      }
    ]
  }),

  Q({
    id: "k_zone_nail_001",
    title: "Easy: Zone Nail Touch",
    difficulty: 1,
    pool: "kiddie",
    prompt: "They’re in a 2-3 zone. You catch at the nail (free throw line). Defender is late. Best action?",
    choices: [
      {
        id: "a",
        label: "Turn and shoot the open short jumper OR force collapse then pass",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: nail touch breaks zones.",
        coach: "Nail touch forces the zone to collapse. If open, shoot; if they collapse, kick to corners/dunker spot.",
        tag: "shot",
        best: true
      },
      {
        id: "b",
        label: "Back dribble out to reset",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You gave up the advantage spot.",
        coach: "Zone wants hesitation. Nail is the pressure point—don’t retreat.",
        tag: "other"
      },
      {
        id: "c",
        label: "One-hand risky skip pass through traffic",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Sometimes good, but take the simple shot/collapse first.",
        coach: "Skips are great when the defense is already collapsed. First force the collapse.",
        tag: "pass"
      }
    ]
  }),

  Q({
    id: "k_endgame_up3_001",
    title: "Easy: Up 3 (No Threes)",
    difficulty: 1,
    pool: "kiddie",
    prompt: "You’re up 3 with 8 seconds left on defense. What’s priority?",
    choices: [
      {
        id: "a",
        label: "Run them off the 3 (give up a 2), consider foul strategy if coached",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: only losing shot is a 3.",
        coach: "Context changes everything. Your loss condition is a 3. Sell out to deny it.",
        tag: "other",
        best: true
      },
      {
        id: "b",
        label: "Play normal defense",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "Normal defense can give up a tying 3.",
        coach: "Normal rules don’t apply. Score/time dictate priorities.",
        tag: "other"
      },
      {
        id: "c",
        label: "Help off the best shooter",
        to: "end",
        grade: "bad",
        score: 1,
        feedback: "You’re giving up the only shot that beats you.",
        coach: "Never help off the best shooter when up 3 late.",
        tag: "other"
      }
    ]
  }),

  Q({
    id: "k_drop_pullup_001",
    title: "Easy: PnR vs Drop",
    difficulty: 1,
    pool: "kiddie",
    prompt: "High PnR. Big is in DROP (below the level). Defender goes over. You have space at top. Best punish?",
    choices: [
      {
        id: "a",
        label: "Take the open pull-up jumper",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: drop concedes the pull-up.",
        coach: "Drop coverage is built to protect the rim and give up pull-ups. Make them pay until they change coverage.",
        tag: "shot",
        best: true
      },
      {
        id: "b",
        label: "Drive straight into the rim protector",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Can work, but it’s what drop wants.",
        coach: "You can drive if you can snake/shift the big, but pure rim attacks are lower leverage vs drop.",
        tag: "drive"
      },
      {
        id: "c",
        label: "Pick up dribble and throw it backward",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You gave up advantage.",
        coach: "If you have space, shoot or create a paint touch—don’t bail out.",
        tag: "pass"
      }
    ]
  }),

  Q({
    id: "k_switch_attack_001",
    title: "Easy: Switch Mismatch",
    difficulty: 1,
    pool: "kiddie",
    prompt: "PnR switch. A big is now guarding you on the perimeter with space. Best option?",
    choices: [
      {
        id: "a",
        label: "Attack downhill to force help, then make the simple read",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: punish the mismatch.",
        coach: "A big in space is a mismatch. Get downhill to create an advantage shot or force help.",
        tag: "drive",
        best: true
      },
      {
        id: "b",
        label: "Reset and call for another screen",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You wasted the mismatch.",
        coach: "Don’t give the defense time to re-organize. Mismatch is the advantage.",
        tag: "other"
      },
      {
        id: "c",
        label: "Take a deep contested 3 immediately",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Fine sometimes, but not best use of the mismatch.",
        coach: "If they’re backing up a lot it’s okay. Usually, downhill pressure is higher leverage.",
        tag: "shot"
      }
    ]
  }),

  Q({
    id: "k_help_corner_001",
    title: "Easy: Help Comes from Corner",
    difficulty: 1,
    pool: "kiddie",
    prompt: "You drive middle. Corner defender leaves the corner to help at the rim. Best read?",
    choices: [
      {
        id: "a",
        label: "Kick to the corner shooter",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: punish corner help.",
        coach: "Corner help is the biggest help. Your read is simple: corner is open → pass for a 3.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Force a tough layup over 2 defenders",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You ignored the best shot.",
        coach: "If the corner helps, your teammate has the best shot on the floor.",
        tag: "shot"
      },
      {
        id: "c",
        label: "Jump stop and pivot until trapped",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Sometimes works, but you risk turnovers.",
        coach: "Decisive kick is cleaner than getting stuck in traffic.",
        tag: "other"
      }
    ]
  }),

  Q({
    id: "k_cut_toplock_001",
    title: "Easy: Top-Lock Counter",
    difficulty: 1,
    pool: "kiddie",
    prompt: "You’re a shooter. Defender top-locks you (denies you going up to the screen). Best counter?",
    choices: [
      {
        id: "a",
        label: "Backcut to the rim",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: punish the deny.",
        coach: "Top-lock is a hard denial—backcut is the automatic answer to force layups or force them to stop denying.",
        tag: "drive",
        best: true
      },
      {
        id: "b",
        label: "Keep fighting for the denied route",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You’re playing into the defense.",
        coach: "If they deny one route, take the counter route immediately.",
        tag: "other"
      },
      {
        id: "c",
        label: "Stand still and call for the ball",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Sometimes okay, but you’re missing the free counter.",
        coach: "Movement creates advantage. Standing still lets them win.",
        tag: "other"
      }
    ]
  }),

  Q({
    id: "k_defense_closeout_001",
    title: "Easy: Defensive Closeout",
    difficulty: 1,
    pool: "kiddie",
    prompt: "You’re closing out to a shooter. Your teammate is at the rim. Best closeout?",
    choices: [
      {
        id: "a",
        label: "Choppy steps, high hands, take away the shot, funnel to help",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: controlled closeout.",
        coach: "Don’t fly by. Contain the shot first, then send the drive into help.",
        tag: "other",
        best: true
      },
      {
        id: "b",
        label: "Sprint full speed and jump past them",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "Easy blow-by.",
        coach: "Flying by gives up a straight-line drive.",
        tag: "other"
      },
      {
        id: "c",
        label: "Stop 6 feet away with no hand up",
        to: "end",
        grade: "bad",
        score: 1,
        feedback: "Wide open shot.",
        coach: "If you’re too far, they shoot. If you’re too wild, they drive. Controlled closeout is key.",
        tag: "other"
      }
    ]
  }),

  // -------------------------
  // PRO (harder half, 10)
  // -------------------------

  Q({
    id: "p_pnr_snake_001",
    title: "Hard: Snake the PnR",
    difficulty: 3,
    pool: "pro",
    prompt: "High PnR. Defender goes over. Big is in drop. Weakside is low-tagging the roller. Best high-IQ option?",
    choices: [
      {
        id: "a",
        label: "Snake dribble to keep defender on your hip and get to the pull-up window",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Elite: controls both defenders and preserves the pull-up/pass.",
        coach: "Snake keeps the chaser behind you and makes the drop big commit. It opens pull-up or pocket/skip depending on tag.",
        tag: "drive",
        best: true
      },
      {
        id: "b",
        label: "Drive straight downhill into the drop big",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Can work, but you’re attacking the strongest part of drop.",
        coach: "Downhill is fine if you can shift the big, but snaking preserves better decision windows.",
        tag: "drive"
      },
      {
        id: "c",
        label: "Pick up dribble early and swing it out",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You gave up advantage and let them reset.",
        coach: "You earned separation; don’t cancel it.",
        tag: "pass"
      }
    ]
  }),

  Q({
    id: "p_weakside_tag_001",
    title: "Hard: Weakside Tag Read",
    difficulty: 3,
    pool: "pro",
    prompt: "PnR. Weakside wing tags the roller (steps into paint). Corner stays hugged. What’s the correct punish?",
    choices: [
      {
        id: "a",
        label: "Kick to the wing that tagged (spray pass) for catch-and-shoot",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: punish the tagger’s help.",
        coach: "Tagger leaves a shooter. Corner is protected, so the spray to the tagger’s man is the clean punish.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Force a lob anyway",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Risky: tag is there to stop lob.",
        coach: "Lob can work if tag is late/out of position, but typically tag is specifically to take it away.",
        tag: "pass"
      },
      {
        id: "c",
        label: "Jump into traffic for a tough finish",
        to: "end",
        grade: "bad",
        score: 1,
        feedback: "Low % and ignores advantage.",
        coach: "If help is committed, the best shot is usually a pass-created shot.",
        tag: "shot"
      }
    ]
  }),

  Q({
    id: "p_ice_side_pnr_001",
    title: "Hard: ICE Side PnR",
    difficulty: 3,
    pool: "pro",
    prompt: "Side PnR. Defense is ICE’ing (forcing you baseline, no middle). Big is up to contain. Best counter?",
    choices: [
      {
        id: "a",
        label: "Reject the screen early and attack middle before ICE is set",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: beat the scheme before it loads.",
        coach: "ICE relies on you using the screen. Rejecting early flips the angles and attacks the part they’re trying to deny.",
        tag: "drive",
        best: true
      },
      {
        id: "b",
        label: "Use the screen anyway and try to squeeze baseline",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Possible but tougher: scheme is designed to trap you there.",
        coach: "If you go baseline into ICE, you’re playing into their help and containment.",
        tag: "drive"
      },
      {
        id: "c",
        label: "Immediately retreat dribble out",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You let them win the possession.",
        coach: "Resetting often means the defense succeeded. Counter with rejection or quick re-screen.",
        tag: "other"
      }
    ]
  }),

  Q({
    id: "p_post_dig_xout_001",
    title: "Hard: Post Dig + X-Out Rotation",
    difficulty: 3,
    pool: "pro",
    prompt: "You post left block. Top defender digs. Weakside rotates X-out behind it. What’s the best first read?",
    choices: [
      {
        id: "a",
        label: "Immediate pass to the digger’s man (top) before rotations complete",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: first pass beats rotations.",
        coach: "The first pass is the most important. If you hit the digger’s man early, you win before the X-out can recover.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Hold the ball and wait to ‘see’ the rotation",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "Too slow: rotations get set, and you get stripped.",
        coach: "Dig is designed to disrupt timing. Quick decision is the answer.",
        tag: "other"
      },
      {
        id: "c",
        label: "Spin baseline into help",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Sometimes works, but it’s not the highest IQ read.",
        coach: "Spin is a move read; the defensive scheme gives you a pass read first.",
        tag: "drive"
      }
    ]
  }),

  Q({
    id: "p_transition_3v2_001",
    title: "Mid/Hard: 3v2 Advantage",
    difficulty: 2,
    pool: "pro",
    prompt: "3v2 in transition. Two defenders are matched up, one is in the middle. Best principle?",
    choices: [
      {
        id: "a",
        label: "Attack the middle defender: force a commitment, then hit the open man",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: make the middle defender choose.",
        coach: "In 3v2 you win by collapsing the middle defender—don’t pass around the perimeter and let them match up.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Swing it around early without forcing a stop",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Can work, but you’re letting them organize.",
        coach: "Early swings can allow defenders to recover. You want a paint touch first.",
        tag: "pass"
      },
      {
        id: "c",
        label: "Take a rushed pull-up jumper",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You skipped a high-efficiency advantage.",
        coach: "Numbers advantage should lead to an uncontested layup/dunk or wide-open 3.",
        tag: "shot"
      }
    ]
  }),

  Q({
    id: "p_double_drag_001",
    title: "Mid/Hard: Double Drag Read",
    difficulty: 2,
    pool: "pro",
    prompt: "Transition double-drag. First big slips, second sets. Defense stunts at first slip, then recovers. Best quick read?",
    choices: [
      {
        id: "a",
        label: "Hit the first slip if it’s truly open; otherwise use second screen to create advantage",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: read slip window first, then flow.",
        coach: "Double-drag is about first-window slip reads and second-window creation. Don’t predetermine.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Ignore the slip every time and force the second screen",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Leaves points on the table.",
        coach: "If the slip is open, that’s free value. Forcing the second action every time is slower.",
        tag: "other"
      },
      {
        id: "c",
        label: "Throw a late lob into traffic",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "Late lobs are turnovers.",
        coach: "Lobs are timing plays. Late = defense already loaded.",
        tag: "pass"
      }
    ]
  }),

  Q({
    id: "p_late_clock_trap_001",
    title: "Hard: Late Clock Trap",
    difficulty: 3,
    pool: "pro",
    prompt: "6 seconds left. You get trapped near sideline. Teammate flashes middle. What’s the winning play?",
    choices: [
      {
        id: "a",
        label: "Pass to the middle flash immediately (short release), then relocate",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: middle flash breaks traps.",
        coach: "Traps are beaten by quick middle release. Middle flash turns 2 defenders into a disadvantage for them.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Try to dribble through the trap",
        to: "end",
        grade: "bad",
        score: 1,
        feedback: "Turnover risk is massive.",
        coach: "Two defenders + sideline is a jail. Don’t hero-dribble.",
        tag: "drive"
      },
      {
        id: "c",
        label: "Throw a looping skip pass across court",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Can work but risky under time/pressure.",
        coach: "Skip is acceptable if you see it early and can throw it on a line. Middle flash is safer.",
        tag: "pass"
      }
    ]
  }),

  Q({
    id: "p_short_roll_4v3_001",
    title: "Hard: 4v3 Short Roll Decision",
    difficulty: 3,
    pool: "pro",
    prompt: "You hit short roll vs blitz. Low man commits to roller. Corner lifts. What’s the correct second read?",
    choices: [
      {
        id: "a",
        label: "Hit the corner lift / wing slot for an open 3 (spray to the next pass)",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: second pass beats low man.",
        coach: "4v3 is ‘draw + kick + extra.’ If low man stops rim, you punish with the next pass to a shooter.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Force the layup through the low man",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You attacked the help that was designed to stop you.",
        coach: "Low man is there to stop rim attempts. Make the pass that creates the open shot.",
        tag: "shot"
      },
      {
        id: "c",
        label: "Pick up dribble and hold it",
        to: "end",
        grade: "bad",
        score: 1,
        feedback: "You killed the advantage.",
        coach: "In 4v3 you must be fast. Holding lets the defense rotate back.",
        tag: "other"
      }
    ]
  }),

  Q({
    id: "p_defense_stunt_recover_001",
    title: "Mid/Hard: Stunt & Recover",
    difficulty: 2,
    pool: "pro",
    prompt: "You’re weakside wing defender. Ball handler drives middle. Your job is to help without giving up the corner 3. Best technique?",
    choices: [
      {
        id: "a",
        label: "Stunt one step with high hands, show body, then recover on the pass",
        to: "end",
        grade: "good",
        score: 10,
        feedback: "Correct: help without fully committing.",
        coach: "A stunt buys time for the on-ball defender/rear contest while keeping you close enough to recover to shooters.",
        tag: "other",
        best: true
      },
      {
        id: "b",
        label: "Fully commit to the ball and leave the corner",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "You gave up a corner 3.",
        coach: "Corner 3s are the most efficient. Don’t over-help unless it’s a guaranteed layup stop.",
        tag: "other"
      },
      {
        id: "c",
        label: "Don’t help at all",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Sometimes okay, but you’re not supporting the drive defense.",
        coach: "You still need to stunt to influence the drive—just don’t abandon your shooter.",
        tag: "other"
      }
    ]
  }),

  Q({
    id: "p_euro_help_read_001",
    title: "Hard: Rim Help Read (Finish vs Pass)",
    difficulty: 3,
    pool: "pro",
    prompt: "You beat your man. Rim protector steps up. Dunker spot is occupied. Corner shooter is tagged by a late closeout. Best read?",
    choices: [
      {
        id: "a",
        label: "Hit the dunker spot if rim commits; otherwise finish with a controlled gather",
        to: "end",
        grade: "good",
        score: 9,
        feedback: "Correct: read the rim’s chest—pass if fully committed.",
        coach: "The rim protector’s chest tells you everything. If he fully commits, dump-off is best; if he stays vertical, you finish.",
        tag: "pass",
        best: true
      },
      {
        id: "b",
        label: "Always force the finish over the rim protector",
        to: "end",
        grade: "bad",
        score: 2,
        feedback: "Low % and ignores a clean teammate shot.",
        coach: "Finishing over set rim protection is the hardest shot in basketball. Don’t ignore the dump-off.",
        tag: "shot"
      },
      {
        id: "c",
        label: "Throw a late cross-court skip to the corner",
        to: "end",
        grade: "ok",
        score: 6,
        feedback: "Risky unless you can throw a laser early.",
        coach: "Skips are fine if early and on-a-line. Dunker is usually safer and faster.",
        tag: "pass"
      }
    ]
  })
];

// Convenience pools
export const KIDDIE_POOL = SCENARIOS.filter((s) => s.pool === "kiddie");
export const PRO_POOL = SCENARIOS.filter((s) => s.pool === "pro");
