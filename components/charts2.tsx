"use client";
import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { fontSize: 11, fill: "#78828e", fontFamily: "var(--font-plex-mono)" };
const TIP = { fontSize: 12, border: "1px solid #dcdfe4", borderRadius: 4, boxShadow: "none" };
export const COLORS = { brand: "#064a82", amber: "#f5a800", sky: "#6f93b5", ok: "#17794a", bad: "#b3261e", grey: "#9aa5b1", warn: "#b25e00" };

export interface SeriesDef { key: string; name: string; color?: string; kind?: "bar" | "line" | "area"; dashed?: boolean; stack?: string }

export function Series({ data, series, height = 260, yFmt, tipFmt, refLine, yDomain, label, onPoint }: {
  data: Record<string, string | number>[]; series: SeriesDef[]; height?: number; yFmt?: (n: number) => string; tipFmt?: (n: number, name: string) => string;
  refLine?: { y: number; label: string }; yDomain?: [number | "auto", number | "auto"]; label: string; onPoint?: (row: Record<string, string | number>) => void;
}) {
  const many = data.length > 45;
  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 10, left: -8, bottom: 0 }} onClick={(e) => { const p = (e as { activePayload?: { payload: Record<string, string | number> }[] })?.activePayload?.[0]?.payload; if (p && onPoint) onPoint(p); }}>
          <CartesianGrid stroke="#e6e9ed" vertical={false} />
          <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval={many ? Math.ceil(data.length / 12) : "preserveStartEnd"} minTickGap={16} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} tickFormatter={yFmt} domain={yDomain} width={52} />
          <Tooltip contentStyle={TIP} cursor={{ fill: "#f1f5f9" }} formatter={(v, n) => [tipFmt ? tipFmt(Number(v), String(n)) : Number(v).toLocaleString("en-IN"), n]} />
          {series.length > 1 && <Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />}
          {refLine && <ReferenceLine y={refLine.y} stroke={COLORS.amber} strokeWidth={2} strokeDasharray="5 4" label={{ value: refLine.label, position: "insideTopRight", fontSize: 11, fill: "#8a5d00", dy: -4 }} />}
          {series.map((s) => s.kind === "line" ? <Line key={s.key} dataKey={s.key} name={s.name} stroke={s.color ?? COLORS.brand} strokeWidth={2} strokeDasharray={s.dashed ? "5 4" : undefined} dot={data.length < 20 ? { r: 2.5 } : false} isAnimationActive={false} />
            : s.kind === "area" ? <Area key={s.key} dataKey={s.key} name={s.name} stroke={s.color ?? COLORS.brand} fill={s.color ?? COLORS.brand} fillOpacity={0.12} strokeWidth={2} isAnimationActive={false} />
            : <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color ?? COLORS.brand} stackId={s.stack} maxBarSize={36} radius={s.stack ? 0 : [2, 2, 0, 0]} isAnimationActive={false} />)}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HBars({ data, height, fmt, label, onBar, width = 120 }: { data: { name: string; value: number; color?: string }[]; height?: number; fmt?: (n: number) => string; label: string; onBar?: (name: string) => void; width?: number }) {
  return (
    <div style={{ height: height ?? Math.max(120, data.length * 30 + 20) }} role="img" aria-label={label}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 56, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e6e9ed" horizontal={false} />
          <XAxis type="number" tick={AXIS} axisLine={false} tickLine={false} tickFormatter={fmt} />
          <YAxis type="category" dataKey="name" width={width} tick={{ ...AXIS, fontFamily: "var(--font-plex-sans)", fill: "#4a5663", fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={TIP} cursor={{ fill: "#f1f5f9" }} formatter={(v) => [fmt ? fmt(Number(v)) : Number(v).toLocaleString("en-IN"), ""]} />
          <Bar dataKey="value" barSize={14} radius={[0, 2, 2, 0]} isAnimationActive={false} onClick={(d) => onBar?.((d as unknown as { name: string }).name)} cursor={onBar ? "pointer" : undefined}
            label={{ position: "right", fontSize: 11, fill: "#4a5663", formatter: (v: unknown) => (fmt ? fmt(Number(v)) : Number(v).toLocaleString("en-IN")) }}>
            {data.map((d) => <Cell key={d.name} fill={d.color ?? COLORS.brand} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
