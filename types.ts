export type GymValue = "none" | "low" | "high";
export type EventValue = "none" | "low" | "high";

export type PlogEntry = {
  date: string; // YYYY-MM-DD
  deep: number;
  shallow: number;
  mundane: number; // hours, same weight as shallow
  gym: GymValue;
  sleep: number; // 1-5
  diet: number; // 1-5
  social: number; // 0-3, friends & family
  event: EventValue; // in-person: no / low / high
  negatives: number; // 0 to ∞, bad activities (subtracted from score)
  readingMinutes: number; // 0-5 category: No reading .. Great reading (legacy: old minutes migrated to 0-5)
  notes: string; // free-form notes for the day
};

const STORAGE_KEY = "plog";

export function migrateEntry(e: Record<string, unknown>): PlogEntry {
  const gym = e.gym;
  let gymVal: GymValue = "none";
  if (gym === "low" || gym === "high") gymVal = gym;
  else if (gym === true || gym === "yes") gymVal = "high";
  const sleep = typeof e.sleep === "number" ? Math.min(5, Math.max(1, e.sleep)) : 3;
  const diet = typeof e.diet === "number" ? Math.min(5, Math.max(1, e.diet)) : 3;
  const social = typeof e.social === "number" ? Math.min(2, Math.max(0, e.social)) : 0;
  const ev = e.event;
  let eventVal: EventValue = "none";
  if (ev === "low" || ev === "high") eventVal = ev;
  else if (ev === "network") eventVal = "low";
  else if (ev === "interest") eventVal = "high";
  const mundane = typeof e.mundane === "number" && e.mundane >= 0 ? e.mundane : 0;
  const negatives = typeof e.negatives === "number" && e.negatives >= 0 ? e.negatives : 0;
  let readingMinutes = typeof e.readingMinutes === "number" && e.readingMinutes >= 0 ? e.readingMinutes : 0;
  // Legacy: old minutes to 0–5
  if (readingMinutes > 5) {
    if (readingMinutes <= 12) readingMinutes = 1;
    else if (readingMinutes <= 24) readingMinutes = 2;
    else readingMinutes = 2;
  }
  // Now 0–2 only (None / little / lots)
  if (readingMinutes > 2) readingMinutes = 2;
  const notes = typeof e.notes === "string" ? e.notes : "";
  return {
    date: String(e.date ?? ""),
    deep: Number(e.deep) || 0,
    shallow: Number(e.shallow) || 0,
    mundane,
    gym: gymVal,
    sleep,
    diet,
    social,
    event: eventVal,
    negatives,
    readingMinutes,
    notes,
  };
}

function getStored(): PlogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, unknown>[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((e) => migrateEntry(e));
  } catch {
    return [];
  }
}

export function sortByDateDesc(entries: PlogEntry[]): PlogEntry[] {
  return [...entries].sort((a, b) => (b.date > a.date ? 1 : -1));
}

export function loadEntries(): PlogEntry[] {
  return sortByDateDesc(getStored());
}

export function saveEntry(entry: PlogEntry): void {
  const current = getStored();
  const filtered = current.filter((e) => e.date !== entry.date);
  const next = sortByDateDesc([...filtered, entry]);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export function deleteEntry(date: string): void {
  const next = getStored().filter((e) => e.date !== date);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export function saveEntries(entries: PlogEntry[]): void {
  const byDate = new Map<string, PlogEntry>();
  [...entries].reverse().forEach((e) => byDate.set(e.date, e));
  const next = sortByDateDesc(Array.from(byDate.values()));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}
