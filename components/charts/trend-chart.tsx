"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/format";

export type TrendPoint = { key: string; label: string; value: number | null; note?: string };

const compact = (v: number) => (v >= 100000 ? `${(v / 100000).toFixed(1)}L` : v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`);

/**
 * Bar chart in the reference style: the highlighted period in blue, the rest in
 * light grey, minimal gridlines, a value pill over the highlighted bar, a
 * visible title/unit/period, tooltips on tap and a text summary for screen readers.
 */
export function TrendChart({
  title,
  unit,
  period,
  data,
  highlightKey,
  summary,
  height = 210,
  headerRight,
  footer,
  onSelect,
  className,
}: {
  title: string;
  unit: string;
  period: string;
  data: TrendPoint[];
  highlightKey?: string;
  summary: string;
  height?: number;
  headerRight?: ReactNode;
  footer?: ReactNode;
  onSelect?: (key: string) => void;
  className?: string;
}) {
  const chartData = data.map((d) => ({ ...d, plot: d.value ?? 0 }));
  return (
    <figure className={cn("rounded-[var(--radius-card)] bg-card p-4 shadow-[var(--shadow-card)] sm:p-5", className)}>
      <figcaption className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-ink">{title}</p>
          <p className="text-[12.5px] text-ink-2">
            {unit} · {period}
          </p>
        </div>
        {headerRight}
      </figcaption>
      <div className="mt-4" style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 28, right: 4, bottom: 0, left: 4 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke="#EEF0F3" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#6B7385", fontSize: 12 }} interval={0} />
            <YAxis hide domain={[0, (max: number) => Math.max(max * 1.12, 1)]} />
            <Tooltip
              cursor={{ fill: "rgba(52,120,246,0.06)", radius: 12 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as TrendPoint;
                return (
                  <div className="rounded-xl bg-ink px-3 py-2 text-[12px] text-white shadow-lg">
                    <p className="font-semibold">{p.label}</p>
                    <p className="tabular">{p.value == null ? "No data" : `${p.value.toLocaleString("en-IN")} ${unit}`}</p>
                    {p.note && <p className="text-white/70">{p.note}</p>}
                  </div>
                );
              }}
            />
            <Bar dataKey="plot" radius={[10, 10, 10, 10]} isAnimationActive={false} onClick={(d) => onSelect?.((d as unknown as TrendPoint).key)} style={onSelect ? { cursor: "pointer" } : undefined}>
              {chartData.map((d) => (
                <Cell key={d.key} fill={d.value == null ? "transparent" : d.key === highlightKey ? "#3478F6" : "#E9ECF1"} />
              ))}
              <LabelList
                dataKey="plot"
                content={(props) => {
                  const { x, y, width, index } = props as { x: number; y: number; width: number; index: number };
                  const d = chartData[index];
                  if (!d || d.key !== highlightKey || d.value == null) return null;
                  const text = compact(d.value);
                  const w = text.length * 7 + 16;
                  return (
                    <g>
                      <rect x={x + width / 2 - w / 2} y={y - 26} width={w} height={20} rx={10} fill="#EAF2FF" />
                      <text x={x + width / 2} y={y - 12} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="#2463D8">
                        {text}
                      </text>
                    </g>
                  );
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="sr-only">{summary}</p>
      {footer && <div className="mt-3">{footer}</div>}
    </figure>
  );
}
