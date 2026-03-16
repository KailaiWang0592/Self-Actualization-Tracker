"use client";

import { useState, useEffect, useCallback, useMemo, Fragment } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import type { PlogEntry } from "@/types";
import { loadEntries, saveEntries, deleteEntry } from "@/lib/plog-storage";
import { computeEloFromEntries, getRank, getRankIndex, RANK_THRESHOLDS } from "@/lib/elo";

import rankImg0 from "@/app/images/1-peddle.png";
import rankImg1 from "@/app/images/2-sandwich.png";
import rankImg2 from "@/app/images/3-clownfish.png";
import rankImg3 from "@/app/images/4-joker.png";
import rankImg4 from "@/app/images/5-bard.png";
import rankImg5 from "@/app/images/6-adventurer.png";
import rankImg6 from "@/app/images/7-swordman.png";
import rankImg7 from "@/app/images/8-hero.png";
import rankImg8 from "@/app/images/9-mage.png";
import rankImg9 from "@/app/images/10-cosmic.png";

const RANK_IMAGES = [rankImg0, rankImg1, rankImg2, rankImg3, rankImg4, rankImg5, rankImg6, rankImg7, rankImg8, rankImg9];

const ChartsSection = dynamic(() => import("@/app/ChartsSection"), { ssr: false });

function todayISO(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function dayBefore(iso: string): string {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/* Score: points per component, then normalized to [0, 100]. Hours can be decimals (e.g. 0.5). */
const DEEP_PTS_PER_HR = 150;
const SHALLOW_PTS_PER_HR = 50;
const MUNDANE_PTS_PER_HR = 50;
const GYM_POINTS: Record<string, number> = { none: 0, low: 100, high: 150 };
const SLEEP_POINTS: Record<number, number> = { 1: 0, 2: 50, 3: 100, 4: 150, 5: 200 };
const DIET_POINTS: Record<number, number> = { 1: 0, 2: 25, 3: 50, 4: 75, 5: 100 };
const SOCIAL_POINTS: Record<number, number> = { 0: 0, 1: 50, 2: 100 };
const EVENT_POINTS: Record<string, number> = { none: 0, low: 100, high: 200 };
const READING_POINTS: Record<number, number> = { 0: 0, 1: 25, 2: 50 };
const NEGATIVES_PTS_PER = 100;
const SCORE_SCALE = 100;
// Max raw for normalization (12h each work type, then max for each category)
const SCORE_MAX_RAW =
  DEEP_PTS_PER_HR * 12 +
  SHALLOW_PTS_PER_HR * 12 +
  MUNDANE_PTS_PER_HR * 12 +
  GYM_POINTS.high +
  SLEEP_POINTS[5] +
  DIET_POINTS[5] +
  SOCIAL_POINTS[2] +
  EVENT_POINTS.high +
  READING_POINTS[2];

const SLEEP_LABELS: Record<number, string> = { 1: "Poor", 2: "Fair", 3: "Okay", 4: "Good", 5: "Great" };
const DIET_LABELS: Record<number, string> = { 1: "Poor", 2: "Fair", 3: "Okay", 4: "Good", 5: "Great" };
const READING_LABELS: Record<number, string> = { 0: "None", 1: "little", 2: "lots" };
const SOCIAL_LABELS: Record<number, string> = { 0: "None", 1: "Little", 2: "Lots" };
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getRawScore(e: PlogEntry): number {
  const deepPts = e.deep * DEEP_PTS_PER_HR;
  const shallowPts = e.shallow * SHALLOW_PTS_PER_HR;
  const mundanePts = e.mundane * MUNDANE_PTS_PER_HR;
  const gymPts = GYM_POINTS[e.gym] ?? 0;
  const sleepPts = SLEEP_POINTS[Math.min(5, Math.max(1, e.sleep))] ?? 0;
  const dietPts = DIET_POINTS[Math.min(5, Math.max(1, e.diet))] ?? 0;
  const socialPts = SOCIAL_POINTS[Math.min(2, Math.max(0, e.social))] ?? 0;
  const eventPts = EVENT_POINTS[e.event] ?? 0;
  const readingPts = READING_POINTS[Math.min(2, Math.max(0, e.readingMinutes))] ?? 0;
  const negPts = NEGATIVES_PTS_PER * Math.max(0, e.negatives);
  return deepPts + shallowPts + mundanePts + gymPts + sleepPts + dietPts + socialPts + eventPts + readingPts - negPts;
}

function computeScore(e: PlogEntry): number {
  const raw = getRawScore(e);
  return Math.min(SCORE_SCALE, Math.max(0, (raw / SCORE_MAX_RAW) * SCORE_SCALE));
}

function parseNum(s: string): number {
  const n = parseFloat(s);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

const defaultEntry = (): PlogEntry => ({
  date: todayISO(),
  deep: 0,
  shallow: 0,
  mundane: 0,
  gym: "none",
  sleep: 1,
  diet: 1,
  social: 0,
  event: "none",
  negatives: 0,
  readingMinutes: 0,
  notes: "",
});

type NumericField = "deep" | "shallow" | "mundane" | "negatives";

export default function Home() {
  const [tab, setTab] = useState<"log" | "data" | "methodology">("log");
  const [entries, setEntries] = useState<PlogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingNumeric, setEditingNumeric] = useState<{ date: string; field: NumericField } | null>(null);
  const [draftStr, setDraftStr] = useState("");

  const refresh = useCallback(() => {
    setLoading(true);
    loadEntries()
      .then((data) => {
        setEntries(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load entries:", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const persist = useCallback(() => {
    saveEntries(entries).catch((err) => console.error("Failed to save entries:", err));
  }, [entries]);

  const updateRow = useCallback(
    (date: string, field: keyof PlogEntry, value: string | number | boolean) => {
      setEntries((prev) =>
        prev.map((e) =>
          e.date === date
            ? { ...e, [field]: value }
            : e
        )
      );
    },
    []
  );

  const handleCellBlur = useCallback(
    (date: string, field: keyof PlogEntry, raw: string) => {
      if (field === "date") {
        const trimmed = raw.trim();
        if (!trimmed) return;
        const iso = trimmed.slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
          setEntries((prev) =>
            prev.map((e) =>
              e.date === date ? { ...e, date: iso } : e
            )
          );
        }
      } else if (field === "deep" || field === "shallow" || field === "mundane" || field === "negatives") {
        updateRow(date, field, parseNum(raw));
        setEditingNumeric(null);
      }
    },
    [updateRow]
  );

  const handleCellChange = useCallback(
    (date: string, field: keyof PlogEntry, value: string) => {
      if (field === "date") {
        setEntries((prev) =>
          prev.map((e) => (e.date === date ? { ...e, date: value } : e))
        );
      } else if (field === "deep" || field === "shallow" || field === "mundane" || field === "negatives") {
        setDraftStr(value);
      }
    },
    []
  );

  const focusNumeric = useCallback((date: string, field: NumericField, current: number) => {
    setEditingNumeric({ date, field });
    setDraftStr(current === 0 ? "" : String(current));
  }, []);

  const displayNumeric = useCallback(
    (date: string, field: NumericField, value: number) => {
      if (editingNumeric?.date === date && editingNumeric?.field === field) return draftStr;
      return String(value);
    },
    [editingNumeric, draftStr]
  );

  const addRow = useCallback(() => {
    setEntries((prev) => {
      const base = prev.length > 0 ? dayBefore(prev[prev.length - 1].date) : todayISO();
      return [...prev, { ...defaultEntry(), date: base }];
    });
  }, []);

  const deleteRow = useCallback(
    (date: string) => {
      deleteEntry(date).then(() => refresh());
    },
    [refresh]
  );

  // Persist when leaving the sheet (blur) or when entries change after a short delay
  useEffect(() => {
    if (tab !== "log" || entries.length === 0) return;
    const t = setTimeout(persist, 400);
    return () => clearTimeout(t);
  }, [tab, entries, persist]);

  // Stats from entries
  const n = entries.length;
  const avgDeep =
    n === 0 ? 0 : entries.reduce((s, e) => s + e.deep, 0) / n;
  const avgShallow =
    n === 0 ? 0 : entries.reduce((s, e) => s + e.shallow, 0) / n;
  const gymDays = entries.filter((e) => e.gym !== "none").length;
  const gymPct = n === 0 ? 0 : (gymDays / n) * 100;
  const avgSleep =
    n === 0 ? 0 : entries.reduce((s, e) => s + e.sleep, 0) / n;
  const avgDiet =
    n === 0 ? 0 : entries.reduce((s, e) => s + e.diet, 0) / n;

  let insight: string | null = null;
  if (n >= 5) {
    const afterGym: number[] = [];
    const afterRest: number[] = [];
    for (let i = 0; i < entries.length - 1; i++) {
      const prevGym = entries[i + 1].gym !== "none";
      if (prevGym) afterGym.push(entries[i].deep);
      else afterRest.push(entries[i].deep);
    }
    if (afterGym.length > 0 && afterRest.length > 0) {
      const avgAfterGym =
        afterGym.reduce((s, v) => s + v, 0) / afterGym.length;
      const avgAfterRest =
        afterRest.reduce((s, v) => s + v, 0) / afterRest.length;
      const diff = round(avgAfterGym - avgAfterRest);
      const more = diff >= 0;
      const h = Math.abs(diff);
      insight = `After gym days, deep work averages ${h}h ${
        more ? "more" : "less"
      } than rest days.`;
    }
  }

  const scoreOverTimeData = useMemo(
    () =>
      [...entries]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((e) => ({ date: e.date, score: round(computeScore(e)) })),
    [entries]
  );
  const avgByGymData = useMemo(() => {
    const labels: Record<string, string> = { none: "Didn't go", low: "Low", high: "High" };
    return (["none", "low", "high"] as const).map((key) => {
      const subset = entries.filter((e) => e.gym === key);
      const avg = subset.length ? subset.reduce((s, e) => s + computeScore(e), 0) / subset.length : 0;
      return { name: labels[key], avg: round(avg), count: subset.length };
    });
  }, [entries]);
  const avgByWeekdayData = useMemo(() => {
    const byDay: number[][] = [[], [], [], [], [], [], []];
    entries.forEach((e) => {
      const d = new Date(e.date + "T12:00:00");
      const dayIndex = d.getDay();
      byDay[dayIndex].push(computeScore(e));
    });
    return WEEKDAYS.map((name, i) => {
      const arr = byDay[i];
      const avg = arr.length ? arr.reduce((s, n) => s + n, 0) / arr.length : 0;
      return { name, avg: round(avg), count: arr.length };
    });
  }, [entries]);
  const contributionData = useMemo(() => {
    let deep = 0, shallow = 0, mundane = 0, gym = 0, sleep = 0, diet = 0, social = 0, event = 0, reading = 0;
    entries.forEach((e) => {
      deep += e.deep * DEEP_PTS_PER_HR;
      shallow += e.shallow * SHALLOW_PTS_PER_HR;
      mundane += e.mundane * MUNDANE_PTS_PER_HR;
      gym += GYM_POINTS[e.gym] ?? 0;
      sleep += SLEEP_POINTS[Math.min(5, Math.max(1, e.sleep))] ?? 0;
      diet += DIET_POINTS[Math.min(5, Math.max(1, e.diet))] ?? 0;
      social += SOCIAL_POINTS[Math.min(2, Math.max(0, e.social))] ?? 0;
      event += EVENT_POINTS[e.event] ?? 0;
      reading += READING_POINTS[Math.min(2, Math.max(0, e.readingMinutes))] ?? 0;
    });
    const total = deep + shallow + mundane + gym + sleep + diet + social + event + reading;
    if (total <= 0) return [];
    return [
      { name: "Deep", value: round(deep) },
      { name: "Shallow", value: round(shallow) },
      { name: "Mundane", value: round(mundane) },
      { name: "Gym", value: round(gym) },
      { name: "Sleep", value: round(sleep) },
      { name: "Diet", value: round(diet) },
      { name: "Social", value: round(social) },
      { name: "Event", value: round(event) },
      { name: "Reading", value: round(reading) },
    ].filter((d) => d.value > 0);
  }, [entries]);

  const { currentElo, eloByDate, eloChangeByDate } = useMemo(
    () =>
      computeEloFromEntries(entries, (e) => e.date, getRawScore),
    [entries]
  );
  const eloOverTimeData = useMemo(
    () =>
      [...entries]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((e) => ({ date: e.date, elo: Math.round(eloByDate.get(e.date) ?? 0) })),
    [entries, eloByDate]
  );
  const rankInfo = useMemo(() => getRank(currentElo), [currentElo]);
  const rankIndex = useMemo(() => getRankIndex(currentElo), [currentElo]);

  return (
    <main className="main--sheet">
      <header className="app-header">
        <h1>Self-Actualization Tracker</h1>
      </header>
      <div className="elo-rank-card" style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 8, padding: "0.85rem 1rem", marginBottom: "1rem" }}>
        <div className="elo-rank-card-inner">
          <div className="elo-rank-current-img">
            <Image src={RANK_IMAGES[rankIndex]} alt={rankInfo.name} width={150} height={150} style={{ objectFit: "contain" }} />
          </div>
          <div className="elo-rank-text">
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "0.5rem 1rem", marginBottom: "0.4rem" }}>
              <span style={{ color: "var(--text)", fontWeight: 600, fontSize: "1.25rem" }}>
                ELO: <span style={{ color: "var(--accent)" }}>{Math.round(currentElo)}</span>
              </span>
              <span style={{ color: "var(--text)", fontWeight: 600, fontSize: "1.25rem" }}>
                Rank: <span style={{ color: "var(--accent)" }}>{rankInfo.name}</span>
              </span>
            </div>
            <p style={{ fontSize: "1rem", color: "var(--text-muted)", margin: 0, fontStyle: "italic", lineHeight: 1.4 }}>{rankInfo.flavor}</p>
          </div>
        </div>
      </div>
      <div className="tabs">
        <button
          type="button"
          className={tab === "log" ? "active" : ""}
          onClick={() => setTab("log")}
        >
          Log
        </button>
        <button
          type="button"
          className={tab === "data" ? "active" : ""}
          onClick={() => setTab("data")}
        >
          Data
        </button>
        <button
          type="button"
          className={tab === "methodology" ? "active" : ""}
          onClick={() => setTab("methodology")}
        >
          Methodology
        </button>
      </div>

      {/* Log tab — editable sheet */}
      <section className={`view ${tab === "log" ? "active" : ""}`}>
        <div className="sheet-actions">
          <button type="button" className="btn-add-row" onClick={addRow}>
            + Add row
          </button>
        </div>
        <div className="sheet-wrap">
          <table className="sheet">
            <thead>
              <tr>
                <th>Date</th>
                <th>Deep (h)</th>
                <th>Shallow (h)</th>
                <th>Mundane (h)</th>
                <th>Gym</th>
                <th>Sleep</th>
                <th>Diet</th>
                <th>Social</th>
                <th>Event</th>
                <th>Reading</th>
                <th>Negatives</th>
                <th>Score</th>
                <th>ELO</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={14} className="sheet-empty">
                    Loading…
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={14} className="sheet-empty">
                    No entries yet. Click “Add row” to start.
                  </td>
                </tr>
              ) : (
                entries.map((e) => (
                  <Fragment key={e.date}>
                    <tr>
                    <td>
                      <input
                        type="date"
                        className="sheet-input"
                        value={e.date}
                        onChange={(ev) =>
                          handleCellChange(e.date, "date", ev.target.value)}
                        onBlur={(ev) =>
                          handleCellBlur(e.date, "date", ev.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="sheet-input sheet-num"
                        value={displayNumeric(e.date, "deep", e.deep)}
                        onFocus={() => focusNumeric(e.date, "deep", e.deep)}
                        onChange={(ev) =>
                          handleCellChange(e.date, "deep", ev.target.value)}
                        onBlur={(ev) =>
                          handleCellBlur(e.date, "deep", ev.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="sheet-input sheet-num"
                        value={displayNumeric(e.date, "shallow", e.shallow)}
                        onFocus={() => focusNumeric(e.date, "shallow", e.shallow)}
                        onChange={(ev) =>
                          handleCellChange(e.date, "shallow", ev.target.value)}
                        onBlur={(ev) =>
                          handleCellBlur(e.date, "shallow", ev.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="sheet-input sheet-num"
                        value={displayNumeric(e.date, "mundane", e.mundane)}
                        onFocus={() => focusNumeric(e.date, "mundane", e.mundane)}
                        onChange={(ev) =>
                          handleCellChange(e.date, "mundane", ev.target.value)}
                        onBlur={(ev) =>
                          handleCellBlur(e.date, "mundane", ev.target.value)}
                      />
                    </td>
                    <td>
                      <select
                        className="sheet-input sheet-select"
                        value={e.gym}
                        onChange={(ev) =>
                          updateRow(e.date, "gym", ev.target.value as PlogEntry["gym"])}
                      >
                        <option value="none">Didn&apos;t go</option>
                        <option value="low">Low effort</option>
                        <option value="high">High effort</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className="sheet-input sheet-select"
                        value={e.sleep}
                        onChange={(ev) =>
                          updateRow(e.date, "sleep", Number(ev.target.value) as PlogEntry["sleep"])}
                      >
                        {([1, 2, 3, 4, 5] as const).map((n) => (
                          <option key={n} value={n}>{SLEEP_LABELS[n]}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="sheet-input sheet-select"
                        value={e.diet}
                        onChange={(ev) =>
                          updateRow(e.date, "diet", Number(ev.target.value) as PlogEntry["diet"])}
                      >
                        {([1, 2, 3, 4, 5] as const).map((n) => (
                          <option key={n} value={n}>{DIET_LABELS[n]}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="sheet-input sheet-select"
                        value={e.social}
                        onChange={(ev) =>
                          updateRow(e.date, "social", Number(ev.target.value) as PlogEntry["social"])}
                      >
                        {([0, 1, 2] as const).map((n) => (
                          <option key={n} value={n}>{SOCIAL_LABELS[n]}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="sheet-input sheet-select"
                        value={e.event}
                        onChange={(ev) =>
                          updateRow(e.date, "event", ev.target.value as PlogEntry["event"])}
                      >
                        <option value="none">No event</option>
                        <option value="low">Low event</option>
                        <option value="high">High event</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className="sheet-input sheet-select"
                        value={e.readingMinutes}
                        onChange={(ev) =>
                          updateRow(e.date, "readingMinutes", Number(ev.target.value))}
                      >
                        {([0, 1, 2] as const).map((n) => (
                          <option key={n} value={n}>{READING_LABELS[n]}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="sheet-input sheet-num"
                        value={displayNumeric(e.date, "negatives", e.negatives)}
                        onFocus={() => focusNumeric(e.date, "negatives", e.negatives)}
                        onChange={(ev) =>
                          handleCellChange(e.date, "negatives", ev.target.value)}
                        onBlur={(ev) =>
                          handleCellBlur(e.date, "negatives", ev.target.value)}
                      />
                    </td>
                    <td className="sheet-score">
                      {round(getRawScore(e))}
                    </td>
                    <td className="sheet-score">
                      {eloChangeByDate.has(e.date) ? (() => {
                        const change = eloChangeByDate.get(e.date)!;
                        const rounded = Math.round(change);
                        if (rounded > 0) return <span className="elo-change elo-gain">+{rounded}</span>;
                        if (rounded < 0) return <span className="elo-change elo-loss">{rounded}</span>;
                        return <span className="elo-change">0</span>;
                      })() : "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-delete"
                        onClick={() => deleteRow(e.date)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                  <tr className="sheet-notes-row">
                    <td colSpan={14} className="sheet-notes-cell">
                      <textarea
                        className="sheet-notes-input"
                        placeholder="Notes for this day…"
                        value={e.notes}
                        onChange={(ev) => updateRow(e.date, "notes", ev.target.value)}
                        onBlur={() => persist()}
                        rows={2}
                      />
                    </td>
                  </tr>
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="sheet-hint">
          One row per day · edit and blur to save
        </p>
      </section>

      {/* Data tab */}
      <section className={`view ${tab === "data" ? "active" : ""}`}>
        <div className="view-content view-content--data">
        {n === 0 ? (
          <p className="empty-state">
            No entries yet — add a row in Log to start.
          </p>
        ) : (
          <>
            <div className="stats-grid">
              <div className="card">
                <h3>Avg deep work</h3>
                <div className="value">{round(avgDeep)}h</div>
              </div>
              <div className="card">
                <h3>Avg shallow work</h3>
                <div className="value">{round(avgShallow)}h</div>
              </div>
              <div className="card">
                <h3>Gym frequency</h3>
                <div className="value">{Math.round(gymPct)}%</div>
              </div>
              <div className="card full-width">
                <h3>Avg sleep / Avg diet</h3>
                <div className="value">
                  {Math.round(avgSleep)} / {Math.round(avgDiet)}
                </div>
              </div>
            </div>
            {insight && (
              <div className="card insight-card">
                <p>{insight}</p>
              </div>
            )}
            <ChartsSection
              scoreOverTimeData={scoreOverTimeData}
              eloOverTimeData={eloOverTimeData}
              avgByGymData={avgByGymData}
              avgByWeekdayData={avgByWeekdayData}
              contributionData={contributionData}
            />
          </>
        )}
        </div>
      </section>

      {/* Methodology tab */}
      <section className={`view ${tab === "methodology" ? "active" : ""}`}>
        <div className="view-content methodology-content">
          <h2 className="methodology-h2">Score (raw)</h2>
          <div className="formula-card" style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 8, padding: "0.85rem 1rem", marginBottom: "1.25rem" }}>
            <div className="formula-main" style={{ color: "#e8e8e8", fontSize: "0.9rem" }}>
              <span className="formula-eq">
                raw = {DEEP_PTS_PER_HR}<span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>D</span><span className="formula-var-label" style={{ fontSize: "0.75em", color: "#888", marginLeft: "0.05em" }}>eep</span></span> + {SHALLOW_PTS_PER_HR}<span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>Sh</span><span className="formula-var-label" style={{ fontSize: "0.75em", color: "#888", marginLeft: "0.05em" }}>allow</span></span> + {MUNDANE_PTS_PER_HR}<span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>M</span><span className="formula-var-label" style={{ fontSize: "0.75em", color: "#888", marginLeft: "0.05em" }}>undane</span></span> (pts/hr) + <span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>G</span><span className="formula-var-label" style={{ fontSize: "0.75em", color: "#888", marginLeft: "0.05em" }}>ym</span></span> 0|100|150 + <span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>Sl</span></span> 0–200 + <span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>Di</span></span> 0–100 + <span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>So</span></span> 0–100 + <span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>E</span></span> 0–200 + <span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>R</span></span> 0–50 − {NEGATIVES_PTS_PER}<span className="formula-var"><span className="formula-var-sym" style={{ color: "#4a9eff", fontWeight: 600, fontStyle: "italic" }}>N</span><span className="formula-var-label" style={{ fontSize: "0.75em", color: "#888", marginLeft: "0.05em" }}>egatives</span></span>
              </span>
              <span className="formula-eq">Normalized score = (raw ÷ {SCORE_MAX_RAW}) × {SCORE_SCALE} → [0, {SCORE_SCALE}] (used in charts only; Log/Data show raw.)</span>
            </div>
            <div className="formula-legend" style={{ marginTop: "0.5rem", paddingTop: "0.5rem", borderTop: "1px solid #2a2a2a", fontSize: "0.7rem", color: "#888" }}>
              Work: Deep 150, Shallow 50, Mundane 50 pts/hr · Gym 0|100|150 · Sleep 0/50/100/150/200 · Diet 0/25/50/75/100 · Social 0/50/100 · Event 0/100/200 · Reading 0/25/50 · Negatives −100 each
            </div>
          </div>

          <h2 className="methodology-h2">ELO rating</h2>
          <div className="card" style={{ marginBottom: "1.25rem" }}>
            <ul className="methodology-list">
              <li><strong>Starting ELO:</strong> 0. ELO cannot go below 0.</li>
              <li><strong>Expected raw score</strong> from current ELO: <code>expectedScore = min(1200, 300 + 0.75 × currentElo)</code>
                <br />Examples: ELO 0 → 300; ELO 400 → 600; ELO 1000 → 1050; ELO 1200+ → 1200.</li>
              <li><strong>Daily change:</strong> <code>eloChange = (rawScore − expectedScore) / 25</code>, then clamped to [−20, +30].</li>
              <li><strong>Update:</strong> <code>newElo = max(0, currentElo + eloChange)</code>. ELO is stored as a decimal; UI shows rounded integer. The Log/Data ELO column shows the <em>change</em> that day (+ green, − red).</li>
            </ul>
          </div>

          <h2 className="methodology-h2">Ranks</h2>
          <p className="methodology-p">Rank is determined by current ELO. All ranks and flavor:</p>
          <div className="rank-gallery">
            {RANK_THRESHOLDS.map((r, i) => {
              const next = RANK_THRESHOLDS[i + 1];
              const range = next ? `${r.minElo}–${next.minElo - 1}` : `${r.minElo}+`;
              return (
                <div key={r.name} className="rank-gallery-item">
                  <div className="rank-gallery-img">
                    <Image src={RANK_IMAGES[i]} alt={r.name} width={150} height={150} style={{ objectFit: "contain" }} />
                  </div>
                  <div className="rank-gallery-meta">
                    <span className="rank-gallery-range">{range}</span>
                    <strong>{r.name}</strong>
                    <span className="rank-gallery-flavor">{r.flavor}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="table-wrap" style={{ marginBottom: "1rem", marginTop: "1rem" }}>
            <table className="methodology-table">
              <thead>
                <tr>
                  <th>ELO range</th>
                  <th>Rank</th>
                  <th>Flavor</th>
                </tr>
              </thead>
              <tbody>
                {RANK_THRESHOLDS.map((r, i) => {
                  const next = RANK_THRESHOLDS[i + 1];
                  const range = next ? `${r.minElo}–${next.minElo - 1}` : `${r.minElo}+`;
                  return (
                    <tr key={r.name}>
                      <td>{range}</td>
                      <td><strong>{r.name}</strong></td>
                      <td style={{ fontStyle: "italic", color: "var(--text-muted)" }}>{r.flavor}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
