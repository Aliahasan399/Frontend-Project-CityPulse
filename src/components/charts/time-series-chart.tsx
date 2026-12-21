"use client";

import { useId } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  unit?: string;
  strokeDasharray?: string;
}

export interface ChartDatum {
  label: string;
  [key: string]: string | number | null;
}

export interface TimeSeriesChartProps {
  data: ChartDatum[];
  series: ChartSeries[];
  kind?: "area" | "line" | "bar";
  height?: number;
  ariaLabel: string;
  formatValue?: (value: number, seriesKey: string) => string;
  formatXLabel?: (label: string) => string;
  formatTooltipLabel?: (label: string) => string;
  yDomain?: [number | "auto" | "dataMin", number | "auto" | "dataMax"];
  showLegend?: boolean;
  allowDecimals?: boolean;
}

interface TooltipPayloadItem {
  name?: string | number;
  value?: string | number | Array<string | number>;
  color?: string;
  dataKey?: string | number;
}

function ChartTooltip({
  active,
  payload,
  label,
  series,
  formatValue,
  formatTooltipLabel,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  series: ChartSeries[];
  formatValue?: (value: number, seriesKey: string) => string;
  formatTooltipLabel?: (label: string) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const labelText = formatTooltipLabel ? formatTooltipLabel(String(label ?? "")) : String(label ?? "");
  return (
    <div className="min-w-36 rounded-xl border border-line-strong bg-surface px-3 py-2 text-xs shadow-[var(--shadow-2)]">
      <p className="mb-1.5 font-medium text-ink">{labelText}</p>
      <ul className="space-y-1">
        {payload.map((item) => {
          const key = String(item.dataKey ?? item.name ?? "");
          const info = series.find((entry) => entry.key === key || entry.label === item.name);
          const numeric = Array.isArray(item.value) ? Number(item.value[0]) : Number(item.value);
          const display = formatValue ? formatValue(numeric, key) : `${Number(numeric).toLocaleString()}${info?.unit ? ` ${info.unit}` : ""}`;
          return (
            <li key={key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-muted">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: info?.color ?? item.color ?? "var(--accent)" }}
                />
                {info?.label ?? key}
              </span>
              <span className="font-medium text-ink tabular">{display}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TimeSeriesChart({
  data,
  series,
  kind = "area",
  height = 260,
  ariaLabel,
  formatValue,
  formatXLabel,
  formatTooltipLabel,
  yDomain,
  showLegend = false,
  allowDecimals = false,
}: TimeSeriesChartProps) {
  const gradientId = useId().replace(/:/g, "");
  const axisTick = { fill: "var(--muted)", fontSize: 11 };
  const gridStroke = "var(--line)";
  const commonTooltip = (
    <Tooltip
      cursor={kind === "bar" ? { fill: "var(--surface-3)", opacity: 0.45 } : { stroke: "var(--line-strong)", strokeWidth: 1 }}
      content={({ active, payload, label }) => (
        <ChartTooltip
          active={Boolean(active)}
          payload={payload as unknown as TooltipPayloadItem[] | undefined}
          label={label}
          series={series}
          formatValue={formatValue}
          formatTooltipLabel={formatTooltipLabel}
        />
      )}
    />
  );

  const legend = showLegend ? (
    <Legend
      verticalAlign="top"
      align="right"
      height={28}
      iconType="circle"
      iconSize={8}
      wrapperStyle={{ fontSize: 11, color: "var(--muted)" }}
    />
  ) : null;

  return (
    <div role="img" aria-label={ariaLabel} style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        {kind === "bar" ? (
          <BarChart data={data} margin={{ top: showLegend ? 28 : 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 4" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="label"
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              minTickGap={18}
              tickFormatter={formatXLabel ? (value) => formatXLabel(String(value)) : undefined}
            />
            <YAxis tick={axisTick} tickLine={false} axisLine={false} domain={yDomain} allowDecimals={allowDecimals} width={44} />
            {commonTooltip}
            {legend}
            {series.map((entry) => (
              <Bar
                key={entry.key}
                dataKey={entry.key}
                name={entry.label}
                fill={entry.color}
                radius={[5, 5, 2, 2]}
                maxBarSize={28}
              />
            ))}
          </BarChart>
        ) : kind === "line" ? (
          <LineChart data={data} margin={{ top: showLegend ? 28 : 8, right: 10, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 4" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="label"
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              minTickGap={18}
              tickFormatter={formatXLabel ? (value) => formatXLabel(String(value)) : undefined}
            />
            <YAxis tick={axisTick} tickLine={false} axisLine={false} domain={yDomain} allowDecimals={allowDecimals} width={44} />
            {commonTooltip}
            {legend}
            {series.map((entry) => (
              <Line
                key={entry.key}
                type="monotone"
                dataKey={entry.key}
                name={entry.label}
                stroke={entry.color}
                strokeWidth={2.2}
                strokeDasharray={entry.strokeDasharray}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                connectNulls
              />
            ))}
          </LineChart>
        ) : (
          <AreaChart data={data} margin={{ top: showLegend ? 28 : 8, right: 10, left: -12, bottom: 0 }}>
            <defs>
              {series.map((entry, index) => (
                <linearGradient key={entry.key} id={`${gradientId}-${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={entry.color} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={entry.color} stopOpacity={0.02} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 4" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="label"
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              minTickGap={18}
              tickFormatter={formatXLabel ? (value) => formatXLabel(String(value)) : undefined}
            />
            <YAxis tick={axisTick} tickLine={false} axisLine={false} domain={yDomain} allowDecimals={allowDecimals} width={44} />
            {commonTooltip}
            {legend}
            {series.map((entry, index) => (
              <Area
                key={entry.key}
                type="monotone"
                dataKey={entry.key}
                name={entry.label}
                stroke={entry.color}
                strokeWidth={2.2}
                fill={`url(#${gradientId}-${index})`}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                connectNulls
              />
            ))}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
