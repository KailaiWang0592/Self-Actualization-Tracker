"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

type ChartProps = {
  scoreOverTimeData: { date: string; score: number }[];
  eloOverTimeData: { date: string; elo: number }[];
  avgByGymData: { name: string; avg: number; count: number }[];
  avgByWeekdayData: { name: string; avg: number; count: number }[];
  contributionData: { name: string; value: number }[];
};

export default function ChartsSection({
  scoreOverTimeData,
  eloOverTimeData,
  avgByGymData,
  avgByWeekdayData,
  contributionData,
}: ChartProps) {
  return (
    <div className="charts-section">
      <div className="charts-row-two">
        <div className="chart-block">
          <h3 className="charts-title">Score over time</h3>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={scoreOverTimeData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fill: "var(--text-muted)", fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis domain={[0, 100]} tick={{ fill: "var(--text-muted)", fontSize: 11 }} width={28} />
                <Tooltip contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8 }} labelStyle={{ color: "var(--text)" }} formatter={(val) => [val != null ? round(Number(val)) : 0, "Score"]} />
                <Line type="monotone" dataKey="score" stroke="var(--accent)" strokeWidth={2} dot={{ fill: "var(--accent)", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="chart-block">
          <h3 className="charts-title">ELO over time</h3>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={eloOverTimeData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fill: "var(--text-muted)", fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis domain={[0, "dataMax + 50"]} tick={{ fill: "var(--text-muted)", fontSize: 11 }} width={36} />
                <Tooltip contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8 }} labelStyle={{ color: "var(--text)" }} formatter={(val) => [val != null ? Number(val) : 0, "ELO"]} />
                <Line type="monotone" dataKey="elo" stroke="var(--accent)" strokeWidth={2} dot={{ fill: "var(--accent)", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <h3 className="charts-title">Avg score by gym</h3>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={avgByGymData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fill: "var(--text-muted)", fontSize: 11 }} width={28} />
            <Tooltip contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8 }} formatter={(val) => [val != null ? round(Number(val)) : 0, "Avg score"]} />
            <Bar dataKey="avg" fill="var(--accent)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <h3 className="charts-title">Avg score by weekday</h3>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={avgByWeekdayData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fill: "var(--text-muted)", fontSize: 11 }} width={28} />
            <Tooltip contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8 }} formatter={(val) => [val != null ? round(Number(val)) : 0, "Avg score"]} />
            <Bar dataKey="avg" fill="var(--accent)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {contributionData.length > 0 && (
        <>
          <h3 className="charts-title">Score contribution (average)</h3>
          <div className="chart-wrap chart-wrap--pie">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={contributionData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  labelLine={{ stroke: "var(--text-muted)" }}
                >
                  {contributionData.map((_, i) => (
                    <Cell key={i} fill={["#4a9eff", "#6eb3ff", "#34c759", "#5ac8fa", "#af52de", "#ff9500", "#ff2d55", "#8e8e93", "#30d158"][i % 9]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8 }} formatter={(val, name) => [typeof val === "number" ? val.toFixed(1) : val, name]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
