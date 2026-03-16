/**
 * ELO rating and rank system.
 * Starting ELO = 0. Expected score = min(1200, 300 + 0.75 * elo). Daily change clamped to [-20, +30].
 */

export type RankInfo = { name: string; flavor: string };

const STARTING_ELO = 0;
const ELO_FLOOR = 0;
const EXPECTED_BASE = 300;
const EXPECTED_COEF = 0.75;
const EXPECTED_MAX = 1200;
const ELO_DIVISOR = 25;
const ELO_CHANGE_MIN = -20;
const ELO_CHANGE_MAX = 30;

export const RANK_THRESHOLDS: { minElo: number; name: string; flavor: string }[] = [
  { minElo: 0, name: "Pathetic Pebble", flavor: "A rock with dreams and questionable momentum." },
  { minElo: 120, name: "Sad Sandwich", flavor: "Technically assembled, spiritually unfinished." },
  { minElo: 240, name: "Confused Clownfish", flavor: "Swimming enthusiastically in the wrong direction." },
  { minElo: 360, name: "Jesting Joker", flavor: "Entertaining chaos counts as progress… probably." },
  { minElo: 480, name: "Baffling Bard", flavor: "Occasionally brilliant, frequently confusing." },
  { minElo: 600, name: "Awkward Adventurer", flavor: "You've left the village, but forgot the map." },
  { minElo: 750, name: "Suave Swordsman", flavor: "Moves with style and surprising competence." },
  { minElo: 900, name: "Hysterical Hero", flavor: "Accomplishing greatness while slightly unhinged." },
  { minElo: 1050, name: "Mythical Mage", flavor: "Reality begins to bend around your schedule." },
  { minElo: 1200, name: "Cosmic Conqueror", flavor: "Productivity so powerful it disturbs the universe." },
];

export function expectedScoreFromElo(currentElo: number): number {
  return Math.min(EXPECTED_MAX, EXPECTED_BASE + EXPECTED_COEF * currentElo);
}

export function getRank(elo: number): RankInfo {
  const rounded = Math.max(ELO_FLOOR, elo);
  let info = RANK_THRESHOLDS[0];
  for (const r of RANK_THRESHOLDS) {
    if (rounded >= r.minElo) info = r;
  }
  return { name: info.name, flavor: info.flavor };
}

/** Returns rank index 0–9 for use with rank images. */
export function getRankIndex(elo: number): number {
  const rounded = Math.max(ELO_FLOOR, elo);
  let index = 0;
  RANK_THRESHOLDS.forEach((r, i) => {
    if (rounded >= r.minElo) index = i;
  });
  return index;
}

export function computeEloFromEntries<T>(
  entries: T[],
  getDate: (e: T) => string,
  getRawScore: (e: T) => number
): { currentElo: number; eloByDate: Map<string, number>; eloChangeByDate: Map<string, number> } {
  const byDateAsc = [...entries].sort((a, b) => (getDate(a) < getDate(b) ? -1 : 1));
  const eloByDate = new Map<string, number>();
  const eloChangeByDate = new Map<string, number>();
  let currentElo = STARTING_ELO;

  for (const e of byDateAsc) {
    const date = getDate(e);
    const expected = expectedScoreFromElo(currentElo);
    const rawScore = getRawScore(e);
    let change = (rawScore - expected) / ELO_DIVISOR;
    change = Math.max(ELO_CHANGE_MIN, Math.min(ELO_CHANGE_MAX, change));
    eloChangeByDate.set(date, change);
    currentElo = Math.max(ELO_FLOOR, currentElo + change);
    eloByDate.set(date, currentElo);
  }

  return { currentElo, eloByDate, eloChangeByDate };
}
