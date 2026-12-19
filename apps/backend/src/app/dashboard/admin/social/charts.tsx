"use client";

// Charts of the admin social pages, in plain SVG (the admin has no chart
// library). Built to the dataviz rules: 2px lines with a 10% wash, columns at
// most 24px wide with a 4px rounded end and a square base, hairline grid,
// one axis, values in text inks (never the series colour), a crosshair or a
// per-column tooltip that the keyboard reaches too (focus, then the arrow
// keys), and a table view under every chart.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { FollowerPoint, SocialPlatform, WeekContent } from "@/lib/social/types";
import {
  PLATFORM_LABEL,
  PLATFORM_SERIES,
  fmtCount,
  fmtDay,
  fmtFull,
  fmtRate,
} from "./social-shared";

// ─── Shared pieces ──────────────────────────────────────────────────────────

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    setWidth(Math.floor(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** Round tick values covering [min, max] (about `count` of them). */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0];
  if (min === max) {
    const pad = Math.max(1, Math.abs(min) * 0.05);
    min -= pad;
    max += pad;
  }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

/** A column: square base on the baseline, 4px rounded data end on top. */
function columnPath(x: number, y: number, w: number, h: number, r = 4): string {
  if (h <= 0) return "";
  const rr = Math.min(r, w / 2, h);
  return [
    `M${x},${y + h}`,
    `V${y + rr}`,
    `Q${x},${y} ${x + rr},${y}`,
    `H${x + w - rr}`,
    `Q${x + w},${y} ${x + w},${y + rr}`,
    `V${y + h}`,
    "Z",
  ].join(" ");
}

function Tooltip({ x, width, children }: { x: number; width: number; children: ReactNode }) {
  // Kept inside the chart: flips to the left of the pointer past the middle.
  const left = x > width / 2;
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-sm"
      style={left ? { right: width - x + 12 } : { left: x + 12 }}
    >
      {children}
    </div>
  );
}

/** One readout row: a short line key in the series colour, the value strong, the name after. */
function ReadoutRow({
  seriesClass,
  value,
  name,
}: {
  seriesClass?: string;
  value: string;
  name: string;
}) {
  return (
    <p className={cn("flex items-center gap-2", seriesClass)}>
      {seriesClass && (
        <span aria-hidden className="h-0.5 w-3 shrink-0 rounded-full bg-[var(--series)]" />
      )}
      <span className="font-semibold tabular-nums text-foreground">{value}</span>
      <span className="text-muted-foreground">{name}</span>
    </p>
  );
}

export function TableView({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: (string | number)[][];
}) {
  return (
    <details className="mt-3 text-sm">
      <summary className="w-fit cursor-pointer text-muted-foreground underline-offset-4 hover:underline">
        Table view
      </summary>
      <div className="mt-2 max-h-72 overflow-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="text-muted-foreground">
              {head.map((h, i) => (
                <th
                  key={h}
                  scope="col"
                  className={cn("py-1.5 pr-4 font-medium", i > 0 && "text-right")}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-border">
                {r.map((c, j) => (
                  <td key={j} className={cn("py-1.5 pr-4", j > 0 && "text-right")}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Arrow keys move the readout along the X positions; Home / End jump. */
function useKeyboardIndex(count: number) {
  const [index, setIndex] = useState<number | null>(null);
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!count) return;
      const cur = index ?? count - 1;
      const next =
        e.key === "ArrowLeft"
          ? Math.max(0, cur - 1)
          : e.key === "ArrowRight"
            ? Math.min(count - 1, cur + 1)
            : e.key === "Home"
              ? 0
              : e.key === "End"
                ? count - 1
                : null;
      if (next === null) return;
      e.preventDefault();
      setIndex(next);
    },
    [count, index]
  );
  return {
    index,
    setIndex,
    focusProps: {
      tabIndex: 0,
      onKeyDown,
      onFocus: () => setIndex((i) => i ?? count - 1),
      onBlur: () => setIndex(null),
    },
  };
}

const AXIS_TEXT = "fill-muted-foreground text-[11px]";
const GRID = "stroke-border";

// ─── Followers over time (one series, line + wash) ──────────────────────────

const LINE_H = 220;
const LINE_M = { top: 16, right: 64, bottom: 28, left: 48 };

export function FollowersChart({
  points,
  platform,
  className,
}: {
  points: FollowerPoint[];
  platform: SocialPlatform;
  className?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const kb = useKeyboardIndex(points.length);

  const geo = useMemo(() => {
    if (points.length < 2 || width < 200) return null;
    const t = points.map((p) => Date.parse(`${p.day}T00:00:00Z`));
    const t0 = t[0];
    const t1 = t[t.length - 1];
    const values = points.map((p) => p.followers);
    const ticks = niceTicks(Math.min(...values), Math.max(...values), 4);
    const y0 = ticks[0];
    const y1 = ticks[ticks.length - 1];
    const plotW = width - LINE_M.left - LINE_M.right;
    const plotH = LINE_H - LINE_M.top - LINE_M.bottom;
    const x = (ms: number) => LINE_M.left + ((ms - t0) / Math.max(1, t1 - t0)) * plotW;
    const y = (v: number) => LINE_M.top + plotH - ((v - y0) / Math.max(1, y1 - y0)) * plotH;
    const xy = points.map((p, i) => [x(t[i]), y(p.followers)] as const);
    const line = xy.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
    const base = LINE_M.top + plotH;
    const area = `${line} L${xy[xy.length - 1][0].toFixed(1)},${base} L${xy[0][0].toFixed(1)},${base} Z`;
    // About one date label per 110px, always the first and the last.
    const nX = Math.max(2, Math.min(6, Math.floor(plotW / 110)));
    const xTicks = Array.from({ length: nX }, (_, i) =>
      Math.round((i * (points.length - 1)) / (nX - 1))
    ).filter((v, i, a) => a.indexOf(v) === i);
    return { ticks, y, xy, line, area, base, plotW, xTicks };
  }, [points, width]);

  const onPointer = (e: React.PointerEvent<SVGRectElement>) => {
    if (!geo) return;
    const box = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (!box) return;
    const px = e.clientX - box.left;
    let best = 0;
    for (let i = 1; i < geo.xy.length; i++) {
      if (Math.abs(geo.xy[i][0] - px) < Math.abs(geo.xy[best][0] - px)) best = i;
    }
    kb.setIndex(best);
  };

  const last = points[points.length - 1];
  const active = kb.index !== null ? kb.index : null;

  return (
    <figure className={cn(PLATFORM_SERIES[platform], className)}>
      <div ref={ref} className="relative w-full">
        {points.length < 2 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            The curve starts with the second snapshot.
          </p>
        ) : (
          geo && (
            <>
              <svg
                width={width}
                height={LINE_H}
                role="img"
                aria-label={`Followers of the ${PLATFORM_LABEL[platform]} account, ${fmtDay(points[0].day, true)} to ${fmtDay(last.day, true)}: from ${fmtFull(points[0].followers)} to ${fmtFull(last.followers)}. Use the arrow keys to read each day.`}
                className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...kb.focusProps}
              >
                {geo.ticks.map((v) => (
                  <g key={v}>
                    <line
                      x1={LINE_M.left}
                      x2={LINE_M.left + geo.plotW}
                      y1={geo.y(v)}
                      y2={geo.y(v)}
                      className={GRID}
                      strokeWidth={1}
                      shapeRendering="crispEdges"
                    />
                    <text
                      x={LINE_M.left - 8}
                      y={geo.y(v)}
                      dy="0.32em"
                      textAnchor="end"
                      className={cn(AXIS_TEXT, "tabular-nums")}
                    >
                      {fmtCount(v)}
                    </text>
                  </g>
                ))}
                {geo.xTicks.map((i) => (
                  <text
                    key={i}
                    x={geo.xy[i][0]}
                    y={LINE_H - 8}
                    textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
                    className={AXIS_TEXT}
                  >
                    {fmtDay(points[i].day)}
                  </text>
                ))}
                <path d={geo.area} className="fill-[var(--series)]" fillOpacity={0.1} />
                <path
                  d={geo.line}
                  fill="none"
                  className="stroke-[var(--series)]"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* End marker and its value (text ink, never the series colour). */}
                <circle
                  cx={geo.xy[geo.xy.length - 1][0]}
                  cy={geo.xy[geo.xy.length - 1][1]}
                  r={4}
                  className="fill-[var(--series)] stroke-card"
                  strokeWidth={2}
                />
                <text
                  x={geo.xy[geo.xy.length - 1][0] + 10}
                  y={geo.xy[geo.xy.length - 1][1]}
                  dy="0.32em"
                  className="fill-foreground text-xs font-semibold tabular-nums"
                >
                  {fmtCount(last.followers)}
                </text>
                {active !== null && (
                  <g aria-hidden>
                    <line
                      x1={geo.xy[active][0]}
                      x2={geo.xy[active][0]}
                      y1={LINE_M.top}
                      y2={geo.base}
                      className="stroke-muted-foreground"
                      strokeWidth={1}
                      shapeRendering="crispEdges"
                    />
                    <circle
                      cx={geo.xy[active][0]}
                      cy={geo.xy[active][1]}
                      r={4}
                      className="fill-[var(--series)] stroke-card"
                      strokeWidth={2}
                    />
                  </g>
                )}
                <rect
                  x={LINE_M.left}
                  y={LINE_M.top}
                  width={geo.plotW}
                  height={geo.base - LINE_M.top}
                  fill="transparent"
                  onPointerMove={onPointer}
                  onPointerLeave={() => kb.setIndex(null)}
                />
              </svg>
              {active !== null && (
                <Tooltip x={geo.xy[active][0]} width={width}>
                  <ReadoutRow
                    seriesClass={PLATFORM_SERIES[platform]}
                    value={fmtFull(points[active].followers)}
                    name="followers"
                  />
                  <p className="mt-1 text-muted-foreground">{fmtDay(points[active].day, true)}</p>
                </Tooltip>
              )}
            </>
          )
        )}
      </div>
      <TableView
        caption="Followers by day"
        head={["Day", "Followers"]}
        rows={[...points].reverse().map((p) => [fmtDay(p.day, true), fmtFull(p.followers)])}
      />
    </figure>
  );
}

// ─── Columns by week (one series, or two stacked) ───────────────────────────

const COL_H = 200;
const COL_M = { top: 20, right: 8, bottom: 28, left: 48 };

interface ColumnSeries {
  key: string;
  label: string;
  seriesClass: string;
  values: number[];
}

/**
 * Weekly columns. One series draws plain columns; two stack bottom to top
 * with a 2px surface gap between the parts. Labels: the latest week and the
 * highest one, on the cap; every value is in the tooltip and the table.
 */
export function WeeklyColumns({
  weeks,
  series,
  unit,
  details,
  caption,
  className,
}: {
  /** Monday of each week, oldest first. */
  weeks: string[];
  series: ColumnSeries[];
  /** "views", "sign-ups"… after the total in the readout. */
  unit: string;
  /** Extra readout lines for week i (posts, rate…). */
  details?: (i: number) => { label: string; value: string }[];
  caption: string;
  className?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const kb = useKeyboardIndex(weeks.length);
  const totals = weeks.map((_, i) => series.reduce((s, x) => s + (x.values[i] ?? 0), 0));
  const max = Math.max(0, ...totals);

  const geo = useMemo(() => {
    if (width < 200 || !weeks.length) return null;
    const ticks = niceTicks(0, Math.max(1, max), 4).filter((v) => v >= 0);
    const top = ticks[ticks.length - 1];
    const plotW = width - COL_M.left - COL_M.right;
    const plotH = COL_H - COL_M.top - COL_M.bottom;
    const band = plotW / weeks.length;
    const barW = Math.min(24, band * 0.6);
    const y = (v: number) => COL_M.top + plotH - (v / Math.max(1, top)) * plotH;
    const cx = (i: number) => COL_M.left + band * i + band / 2;
    return { ticks, y, band, barW, cx, base: COL_M.top + plotH, plotW };
  }, [width, weeks.length, max]);

  const lastI = weeks.length - 1;
  const maxI = totals.indexOf(max);
  const labelled = new Set(max > 0 ? [lastI, maxI] : []);
  const active = kb.index;

  return (
    <figure className={className}>
      {series.length > 1 && (
        <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {series.map((s) => (
            <li key={s.key} className={cn("flex items-center gap-1.5", s.seriesClass)}>
              <span aria-hidden className="size-2.5 rounded-sm bg-[var(--series)]" />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div ref={ref} className="relative w-full">
        {geo && (
          <svg
            width={width}
            height={COL_H}
            role="img"
            aria-label={`${caption}, the last ${weeks.length} weeks. Use the arrow keys to read each week.`}
            className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
            {...kb.focusProps}
          >
            {geo.ticks.map((v) => (
              <g key={v}>
                <line
                  x1={COL_M.left}
                  x2={COL_M.left + geo.plotW}
                  y1={geo.y(v)}
                  y2={geo.y(v)}
                  className={GRID}
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                />
                <text
                  x={COL_M.left - 8}
                  y={geo.y(v)}
                  dy="0.32em"
                  textAnchor="end"
                  className={cn(AXIS_TEXT, "tabular-nums")}
                >
                  {fmtCount(v)}
                </text>
              </g>
            ))}
            {weeks.map((w, i) => {
              const x = geo.cx(i) - geo.barW / 2;
              let acc = 0;
              const stackTop =
                series.length - 1 - [...series].reverse().findIndex((s) => (s.values[i] ?? 0) > 0);
              return (
                <g key={w} opacity={active !== null && active !== i ? 0.55 : 1}>
                  {series.map((s, si) => {
                    const v = s.values[i] ?? 0;
                    if (v <= 0) return null;
                    const yTop = geo.y(acc + v);
                    // 2px surface gap under every part that sits on another.
                    const yBottom = geo.y(acc) - (acc > 0 ? 2 : 0);
                    acc += v;
                    const h = yBottom - yTop;
                    return si === stackTop ? (
                      <path
                        key={s.key}
                        d={columnPath(x, yTop, geo.barW, h)}
                        className={cn("fill-[var(--series)]", s.seriesClass)}
                      />
                    ) : (
                      <rect
                        key={s.key}
                        x={x}
                        y={yTop}
                        width={geo.barW}
                        height={Math.max(0, h)}
                        className={cn("fill-[var(--series)]", s.seriesClass)}
                      />
                    );
                  })}
                  {labelled.has(i) && totals[i] > 0 && (
                    <text
                      x={geo.cx(i)}
                      y={geo.y(totals[i]) - 6}
                      textAnchor="middle"
                      className="fill-foreground text-[11px] font-semibold tabular-nums"
                    >
                      {fmtCount(totals[i])}
                    </text>
                  )}
                  {(i === 0 ||
                    i === lastI ||
                    (weeks.length > 6 && i === Math.floor(lastI / 2))) && (
                    <text
                      x={geo.cx(i)}
                      y={COL_H - 8}
                      textAnchor={i === 0 ? "start" : i === lastI ? "end" : "middle"}
                      dx={i === 0 ? -geo.barW / 2 : i === lastI ? geo.barW / 2 : 0}
                      className={AXIS_TEXT}
                    >
                      {fmtDay(w)}
                    </text>
                  )}
                  <rect
                    x={COL_M.left + geo.band * i}
                    y={COL_M.top}
                    width={geo.band}
                    height={geo.base - COL_M.top}
                    fill="transparent"
                    onPointerMove={() => kb.setIndex(i)}
                    onPointerLeave={() => kb.setIndex(null)}
                  />
                </g>
              );
            })}
          </svg>
        )}
        {geo && active !== null && (
          <Tooltip x={geo.cx(active)} width={width}>
            <p className="mb-1 text-muted-foreground">Week of {fmtDay(weeks[active], true)}</p>
            {series.length > 1 && <ReadoutRow value={fmtFull(totals[active])} name={unit} />}
            {series.map((s) => (
              <ReadoutRow
                key={s.key}
                seriesClass={s.seriesClass}
                value={fmtFull(s.values[active] ?? 0)}
                name={series.length > 1 ? s.label : unit}
              />
            ))}
            {details?.(active).map((d) => (
              <ReadoutRow key={d.label} value={d.value} name={d.label} />
            ))}
          </Tooltip>
        )}
      </div>
      <TableView
        caption={caption}
        head={[
          "Week of",
          ...(series.length > 1
            ? series.map((s) => s.label)
            : [unit[0].toUpperCase() + unit.slice(1)]),
          ...(details ? details(0).map((d) => d.label[0].toUpperCase() + d.label.slice(1)) : []),
        ]}
        rows={weeks
          .map((w, i) => [
            fmtDay(w, true),
            ...series.map((s) => fmtFull(s.values[i] ?? 0)),
            ...(details ? details(i).map((d) => d.value) : []),
          ])
          .reverse()}
      />
    </figure>
  );
}

/** Content published per week: views per column, posts and rate in the readout. */
export function WeeklyViewsChart({
  weeks,
  platform,
}: {
  weeks: WeekContent[];
  platform: SocialPlatform;
}) {
  return (
    <WeeklyColumns
      weeks={weeks.map((w) => w.week)}
      series={[
        {
          key: "views",
          label: "Views",
          seriesClass: PLATFORM_SERIES[platform],
          values: weeks.map((w) => w.views),
        },
      ]}
      unit="views"
      details={(i) => [
        { label: "posts", value: fmtFull(weeks[i].posts) },
        { label: "engagement", value: fmtRate(weeks[i].engagementRate) },
      ]}
      caption="Views of the posts published each week"
    />
  );
}

// ─── Sparkline (row figure, no hover: the row carries the numbers) ──────────

export function Sparkline({
  points,
  platform,
}: {
  points: FollowerPoint[];
  platform: SocialPlatform;
}) {
  const W = 96;
  const H = 28;
  if (points.length < 2) return <span className="inline-block h-7 w-24" aria-hidden />;
  const v = points.map((p) => p.followers);
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const xy = v.map((n, i) => [
    2 + (i / (v.length - 1)) * (W - 8),
    H - 4 - ((n - lo) / Math.max(1, hi - lo)) * (H - 8),
  ]);
  const [ex, ey] = xy[xy.length - 1];
  return (
    <svg width={W} height={H} aria-hidden className={cn("block", PLATFORM_SERIES[platform])}>
      <polyline
        points={xy.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ")}
        fill="none"
        className="stroke-muted-foreground/50"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={ex} cy={ey} r={3} className="fill-[var(--series)]" />
    </svg>
  );
}
