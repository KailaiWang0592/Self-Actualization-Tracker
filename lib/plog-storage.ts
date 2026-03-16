import type { PlogEntry } from "@/types";
import { migrateEntry, sortByDateDesc } from "@/types";
import { getSupabase } from "./supabase";

const STORAGE_KEY = "plog";

function rowToEntry(row: Record<string, unknown>): PlogEntry {
  return migrateEntry({
    ...row,
    readingMinutes: (row as { reading_minutes?: number }).reading_minutes ?? 0,
  });
}

function entryToRow(e: PlogEntry): Record<string, unknown> {
  return {
    date: e.date,
    deep: e.deep,
    shallow: e.shallow,
    mundane: e.mundane,
    gym: e.gym,
    sleep: e.sleep,
    diet: e.diet,
    social: e.social,
    event: e.event,
    negatives: e.negatives,
    reading_minutes: e.readingMinutes,
    notes: e.notes ?? "",
  };
}

function getStoredLocal(): PlogEntry[] {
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

function saveLocal(entries: PlogEntry[]): void {
  if (typeof window === "undefined") return;
  const byDate = new Map<string, PlogEntry>();
  [...entries].reverse().forEach((e) => byDate.set(e.date, e));
  const next = sortByDateDesc(Array.from(byDate.values()));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

function deleteLocal(date: string): void {
  if (typeof window === "undefined") return;
  const next = getStoredLocal().filter((e) => e.date !== date);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export async function loadEntries(): Promise<PlogEntry[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("plog_entries")
      .select("*")
      .order("date", { ascending: false });
    if (error) {
      console.warn("Supabase load failed, falling back to localStorage:", error.message);
      return sortByDateDesc(getStoredLocal());
    }
    const entries = (data ?? []).map((row) => rowToEntry(row as Record<string, unknown>));
    return sortByDateDesc(entries);
  }
  return Promise.resolve(sortByDateDesc(getStoredLocal()));
}

export async function saveEntries(entries: PlogEntry[]): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const rows = entries.map(entryToRow);
    const { error } = await supabase.from("plog_entries").upsert(rows, {
      onConflict: "date",
    });
    if (error) {
      console.warn("Supabase save failed, falling back to localStorage:", error.message);
      saveLocal(entries);
    }
    return;
  }
  saveLocal(entries);
}

export async function deleteEntry(date: string): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from("plog_entries").delete().eq("date", date);
    if (error) {
      console.warn("Supabase delete failed, falling back to localStorage:", error.message);
      deleteLocal(date);
    }
    return;
  }
  deleteLocal(date);
}

export async function saveEntry(entry: PlogEntry): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase
      .from("plog_entries")
      .upsert(entryToRow(entry), { onConflict: "date" });
    if (error) {
      console.warn("Supabase saveEntry failed:", error.message);
    }
    return;
  }
  const current = getStoredLocal();
  const filtered = current.filter((e) => e.date !== entry.date);
  saveLocal(sortByDateDesc([...filtered, entry]));
}
