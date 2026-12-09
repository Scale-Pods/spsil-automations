"use client";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dailyActuals } from "@/lib/data";
import { fmtDate } from "@/lib/format";

const BRAND = "#064a82";
const AMBER = "#f5a800";
const GRID = "#e6e9ed";
const AXIS = { fontSize: 11, fill: "#78828e", fontFamily: "var(--font-plex-mono)" };

const tipStyle = { fontSize: 12, border: "1px solid #dcdfe4", borderRadius: 4, boxShadow: "none" };

export function ProductionChart({ plan }: { plan: number }) {
  const data = dailyActuals.map((d) => ({ day: fmtDate(d.date), actual: d.tmt }));
  return (
    <div className="h-[300px]" role="img" aria-label="Daily TMT output against daily plan">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="day" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} domain={[700, 1050]} />
          <Tooltip contentStyle={tipStyle} cursor={{ fill: "#f1f5f9" }} formatter={(v) => [`${v} MT`, "Actual"]} />
          <ReferenceLine y={plan} stroke={AMBER} strokeWidth={2} strokeDasharray="5 4"
            label={{ value: `Plan ${Math.round(plan)}`, position: "insideTopRight", fontSize: 11, fill: "#8a5d00", dy: -4 }} />
          <Bar dataKey="actual" isAnimationActive={false} fill={BRAND} radius={[2, 2, 0, 0]} maxBarSize={34}>
            {data.map((d, i) => <Cell key={i} fill={d.actual < plan * 0.95 ? "#6f93b5" : BRAND} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DeptChart({ data }: { data: { dept: string; actual: number }[] }) {
  return (
    <div className="h-[260px]" role="img" aria-label="Department-wise performance, achievement percent">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 28, left: 12, bottom: 0 }}>
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis type="number" domain={[70, 100]} ticks={[70, 80, 90, 100]} tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="dept" tick={{ ...AXIS, fontFamily: "var(--font-plex-sans)", fill: "#4a5663", fontSize: 12 }} width={90} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={tipStyle} cursor={{ fill: "#f1f5f9" }} formatter={(v) => [`${v}%`, "Achievement"]} />
          <ReferenceLine x={95} stroke={AMBER} strokeWidth={2} strokeDasharray="5 4" />
          <Bar dataKey="actual" isAnimationActive={false} radius={[0, 2, 2, 0]} barSize={16} label={{ position: "right", fontSize: 11, fill: "#4a5663", fontFamily: "var(--font-plex-mono)" }}>
            {data.map((d, i) => <Cell key={i} fill={d.actual >= 95 ? BRAND : d.actual >= 90 ? "#3f7ab0" : "#9db8d2"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendChart({ series, labels }: { series: { name: string; data: number[]; color?: string }[]; labels: string[] }) {
  const data = labels.map((l, i) => Object.fromEntries([["m", l], ...series.map((s) => [s.name, s.data[i]])]));
  const palette = [BRAND, AMBER, "#6f93b5", "#8a5d00"];
  return (
    <div className="h-[260px]" role="img" aria-label="Performance trend over six months">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="m" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} domain={[80, 100]} />
          <Tooltip contentStyle={tipStyle} />
          {series.map((s, i) => (
            <Line key={s.name} isAnimationActive={false} type="monotone" dataKey={s.name} stroke={s.color ?? palette[i % palette.length]} strokeWidth={2} dot={{ r: 2.5 }} activeDot={{ r: 4 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeeklyChart({ data }: { data: { label: string; plan: number }[] }) {
  return (
    <div className="h-[200px]" role="img" aria-label="Weekly TMT production plan">
      <ResponsiveContainer>
        <BarChart data={data.map((d) => ({ ...d, label: d.label.split(" · ")[0] }))} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={tipStyle} cursor={{ fill: "#f1f5f9" }} formatter={(v) => [`${Math.round(Number(v)).toLocaleString("en-IN")} MT`, "Plan"]} />
          <Bar dataKey="plan" isAnimationActive={false} fill={BRAND} radius={[2, 2, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
