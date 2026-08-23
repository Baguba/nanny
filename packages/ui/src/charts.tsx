import React from "react";
import { cn } from "./utils";

// Zero-dependency SVG charts — server-renderable, crisp on any DPI.

export interface Point {
  label: string;
  value: number;
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.floor(Math.log10(v));
  const base = Math.pow(10, exp);
  return Math.ceil(v / (base / 2)) * (base / 2);
}

// ── Area chart ───────────────────────────────────────────────────────────────

export function AreaChart({
  data,
  height = 180,
  className,
  formatValue = (v: number) => String(Math.round(v)),
  accent = "#1e4d3b",
}: {
  data: Point[];
  height?: number;
  className?: string;
  formatValue?: (v: number) => string;
  accent?: string;
}) {
  const w = 560;
  const h = height;
  const pad = { top: 14, right: 8, bottom: 22, left: 40 };
  const max = niceMax(Math.max(...data.map((d) => d.value), 1));
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;

  const pts = data.map((d, i) => [x(i), y(d.value)] as const);
  const path = smoothPath(pts);
  const area = `${path} L ${x(data.length - 1)} ${pad.top + innerH} L ${pad.left} ${pad.top + innerH} Z`;
  const gridLines = [0, 0.25, 0.5, 0.75, 1];
  const labelEvery = Math.ceil(data.length / 7);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("w-full", className)} role="img">
      <defs>
        <linearGradient id={`area-${accent.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {gridLines.map((g) => {
        const gy = pad.top + innerH * g;
        const val = max * (1 - g);
        return (
          <g key={g}>
            <line x1={pad.left} x2={w - pad.right} y1={gy} y2={gy} stroke="#1e4d3b" strokeOpacity={g === 1 ? 0.18 : 0.07} />
            <text x={pad.left - 6} y={gy + 3.5} textAnchor="end" fontSize="9.5" fill="#1e4d3b" fillOpacity="0.45">
              {formatValue(val)}
            </text>
          </g>
        );
      })}
      <path d={area} fill={`url(#area-${accent.slice(1)})`} />
      <path d={path} fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" />
      {pts.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r="2.4" fill={accent} opacity={i % labelEvery === 0 ? 1 : 0} />
      ))}
      {data.map((d, i) =>
        i % labelEvery === 0 ? (
          <text key={i} x={x(i)} y={h - 6} textAnchor="middle" fontSize="9.5" fill="#1e4d3b" fillOpacity="0.5">
            {d.label}
          </text>
        ) : null,
      )}
    </svg>
  );
}

function smoothPath(pts: readonly (readonly [number, number])[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0]![0]} ${pts[0]![1]}`;
  let d = `M ${pts[0]![0]} ${pts[0]![1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!;
    const [x1, y1] = pts[i]!;
    const cx = (x0 + x1) / 2;
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}

// ── Bar chart ────────────────────────────────────────────────────────────────

export function BarChart({
  data,
  height = 180,
  className,
  formatValue = (v: number) => String(Math.round(v)),
  accent = "#c96f4a",
}: {
  data: Point[];
  height?: number;
  className?: string;
  formatValue?: (v: number) => string;
  accent?: string;
}) {
  const w = 560;
  const h = height;
  const pad = { top: 14, right: 8, bottom: 22, left: 44 };
  const max = niceMax(Math.max(...data.map((d) => d.value), 1));
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;
  const bw = Math.max(4, (innerW / Math.max(data.length, 1)) * 0.55);
  const xc = (i: number) => pad.left + ((i + 0.5) / data.length) * innerW;
  const labelEvery = Math.ceil(data.length / 7);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("w-full", className)} role="img">
      {[0, 0.25, 0.5, 0.75, 1].map((g) => {
        const gy = pad.top + innerH * g;
        return (
          <g key={g}>
            <line x1={pad.left} x2={w - pad.right} y1={gy} y2={gy} stroke="#1e4d3b" strokeOpacity={g === 1 ? 0.18 : 0.07} />
            <text x={pad.left - 6} y={gy + 3.5} textAnchor="end" fontSize="9.5" fill="#1e4d3b" fillOpacity="0.45">
              {formatValue(max * (1 - g))}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const bh = (d.value / max) * innerH;
        return (
          <rect
            key={i}
            x={xc(i) - bw / 2}
            y={pad.top + innerH - bh}
            width={bw}
            height={Math.max(bh, 1)}
            rx={Math.min(3, bw / 2)}
            fill={accent}
            fillOpacity={0.85}
          />
        );
      })}
      {data.map((d, i) =>
        i % labelEvery === 0 ? (
          <text key={i} x={xc(i)} y={h - 6} textAnchor="middle" fontSize="9.5" fill="#1e4d3b" fillOpacity="0.5">
            {d.label}
          </text>
        ) : null,
      )}
    </svg>
  );
}

// ── Donut chart ──────────────────────────────────────────────────────────────

const DONUT_COLORS = ["#1e4d3b", "#c96f4a", "#d99a2b", "#5b7f6e", "#8a5a83", "#4a6fa5"];

export function DonutChart({
  data,
  size = 160,
  thickness = 26,
  centerLabel,
  centerValue,
  className,
}: {
  data: Point[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  className?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = size / 2 - thickness / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className={cn("flex items-center gap-5", className)}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ece7dc" strokeWidth={thickness} />
          {data.map((d, i) => {
            const frac = d.value / total;
            const dash = `${frac * c} ${c}`;
            const el = (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth={thickness}
                strokeDasharray={dash}
                strokeDashoffset={-offset * c}
              />
            );
            offset += frac;
            return el;
          })}
        </svg>
        {(centerValue || centerLabel) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-xl leading-none text-pine-950">{centerValue}</span>
            {centerLabel && <span className="mt-0.5 text-[10px] uppercase tracking-wide text-pine-900/50">{centerLabel}</span>}
          </div>
        )}
      </div>
      <ul className="space-y-1.5 text-[13px]">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
            <span className="text-pine-950">{d.label}</span>
            <span className="text-pine-900/45">
              {d.value} · {Math.round((d.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Sparkline ────────────────────────────────────────────────────────────────

export function Sparkline({
  values,
  width = 96,
  height = 28,
  accent = "#1e4d3b",
  className,
}: {
  values: number[];
  width?: number;
  height?: number;
  accent?: string;
  className?: string;
}) {
  const max = Math.max(...values, 1);
  const pts = values.map(
    (v, i) => [(i / Math.max(values.length - 1, 1)) * width, height - (v / max) * (height - 4) - 2] as const,
  );
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={className}>
      <path d={smoothPath(pts)} fill="none" stroke={accent} strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
