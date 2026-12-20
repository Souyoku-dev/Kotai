"use client";

// One chart drawn at full size (inside the overlay) or as a small preview tile.
// Colours come from CSS variables in app/globals.css; recharts needs real
// values, so they are read once from the document.
import { useId, useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Chart, ChartBar, ChartSource, TimelineItem } from "@/lib/agents/charter";
import { WorldMap } from "./world-map";

const fmt = new Intl.NumberFormat("en-IN");
const fmtCompact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const fmtTime = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  timeZoneName: "short",
});

const muted = (pct: number) => `color-mix(in srgb, var(--starlight) ${pct}%, transparent)`;

// ---------- colours ----------

const CHART_VARS = [
  "--violet-dusk",
  "--twilight-lilac",
  "--last-light",
  "--horizon-pink",
  "--starlight",
  "--ink",
] as const;
const noopSubscribe = () => () => {};

function useChartColours() {
  const snapshot = useSyncExternalStore(
    noopSubscribe,
    () => {
      const style = getComputedStyle(document.documentElement);
      return CHART_VARS.map((name) => style.getPropertyValue(name).trim()).join("|");
    },
    () => ""
  );
  const [violetDusk, twilightLilac, lastLight, horizonPink, starlight, ink] = snapshot.split("|");
  return { ready: snapshot !== "", violetDusk, twilightLilac, lastLight, horizonPink, starlight, ink };
}

function isReference(bar: ChartBar) {
  return bar.factId.startsWith("constant:");
}

// ---------- card frame ----------

function sourceKey(s: ChartSource) {
  return `${s.reference ? "ref" : "src"}:${s.name}`;
}

function fetchedLabel(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : fmtTime.format(d);
}

function isHttps(url?: string) {
  if (!url) return false;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

function SourceFooter({ sources }: { sources: ChartSource[] }) {
  const seen = new Set<string>();
  const unique = sources.filter((s) => {
    const k = sourceKey(s);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  if (unique.length === 0) return null;
  return (
    <ul className="font-mono mt-4 grid gap-1 text-[10px] tracking-[0.1em] uppercase" style={{ color: muted(55) }}>
      {unique.map((s) => {
        const time = s.reference ? null : fetchedLabel(s.fetchedAt);
        const name = isHttps(s.url) ? (
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-dotted underline-offset-2 hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]"
          >
            {s.name}
          </a>
        ) : (
          s.name
        );
        return (
          <li key={sourceKey(s)}>
            {s.reference ? "Reference" : "Source"} · {name}
            {time ? ` · fetched ${time}` : null}
          </li>
        );
      })}
    </ul>
  );
}

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <span
      className="font-mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px]"
      style={{ borderColor: muted(12), backgroundColor: muted(4), color: "var(--starlight)" }}
    >
      <span style={{ color: muted(55) }}>{label}</span>
      {value}
    </span>
  );
}

function ChartFrame({ chart, note, children }: { chart: Chart; note?: string; children: ReactNode }) {
  return (
    <figure
      className="m-0 min-w-0 rounded-2xl border p-5 max-md:p-4"
      style={{ backgroundColor: muted(4), borderColor: muted(12), color: "var(--starlight)" }}
    >
      <figcaption>
        <p className="font-sans text-[15px] leading-snug font-medium">{chart.title}</p>
        {chart.takeaway ? (
          <p className="font-sans mt-1 text-[13px] leading-snug" style={{ color: muted(70) }}>
            {chart.takeaway}
          </p>
        ) : null}
      </figcaption>
      {chart.chips?.length || note ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {chart.chips?.map((c) => <Chip key={c.label} label={c.label} value={c.value} />)}
          {note ? <Chip label="Scale" value={note} /> : null}
        </div>
      ) : null}
      <div className="mt-4">{children}</div>
      <SourceFooter sources={chart.sources} />
    </figure>
  );
}

// ---------- tooltip ----------

function GlassTooltip({ bar, unit }: { bar?: ChartBar; unit: string }) {
  if (!bar) return null;
  return (
    <div
      className="rounded-xl border px-3 py-2 text-xs backdrop-blur-md"
      style={{
        backgroundColor: "color-mix(in srgb, var(--ink) 88%, var(--dusk-blue))",
        borderColor: muted(12),
        color: "var(--starlight)",
      }}
    >
      <p className="font-sans">{bar.label}</p>
      <p className="font-mono mt-1 text-[13px]" style={{ color: bar.highlight ? "var(--last-light)" : undefined }}>
        {fmt.format(bar.value)} {unit}
      </p>
      <p className="font-mono mt-1 text-[10px]" style={{ color: muted(55) }}>
        {isReference(bar) ? "Fixed reference value, not live data" : "Live data"}
      </p>
    </div>
  );
}

type TooltipProps = { active?: boolean; payload?: ReadonlyArray<{ payload?: unknown }> };

function tooltipBar(props: TooltipProps) {
  return props.active ? (props.payload?.[0]?.payload as ChartBar | undefined) : undefined;
}

// ---------- horizontal bars ----------

function splitLabel(label: string): [string, string] {
  const colon = label.indexOf(": ");
  if (colon > 0) return [label.slice(0, colon), label.slice(colon + 2)];
  const paren = label.indexOf(" (");
  if (paren > 0) return [label.slice(0, paren), label.slice(paren + 1)];
  return [label, ""];
}

function clip(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

function BarTick({
  x,
  y,
  payload,
  colour,
  maxChars,
}: {
  x?: number | string;
  y?: number | string;
  payload?: { value: string };
  colour: string;
  maxChars: number;
}) {
  const [first, second] = splitLabel(String(payload?.value ?? ""));
  return (
    <text
      x={Number(x)}
      y={Number(y)}
      textAnchor="end"
      fill={colour}
      fillOpacity={0.55}
      fontSize={11}
      fontFamily="var(--font-geist-mono), monospace"
    >
      <tspan x={Number(x) - 8} dy={second ? -2 : 4}>
        {clip(first, maxChars)}
      </tspan>
      {second ? (
        <tspan x={Number(x) - 8} dy={13}>
          {clip(second, maxChars)}
        </tspan>
      ) : null}
    </text>
  );
}

function logDomain(values: number[]): [number, number] {
  const positive = values.filter((v) => v > 0);
  const lo = 10 ** Math.floor(Math.log10(Math.min(...positive)));
  const hi = 10 ** Math.ceil(Math.log10(Math.max(...positive) * 1.05));
  return [lo, hi];
}

function powersOfTen([lo, hi]: [number, number]) {
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v *= 10) ticks.push(v);
  return ticks;
}

function BarBody({ chart, reduced }: { chart: Extract<Chart, { kind: "bar" }>; reduced: boolean }) {
  const colours = useChartColours();
  const gradientId = `bar-${useId().replace(/:/g, "")}`;
  const log = chart.scale === "log" && chart.bars.every((b) => b.value > 0);
  const domain = log ? logDomain(chart.bars.map((b) => b.value)) : undefined;
  const height = Math.max(180, chart.bars.length * 58 + 36);

  return (
    <div
      style={{ height }}
      role="img"
      aria-label={`${chart.title}: ${chart.bars.map((b) => `${b.label} ${fmt.format(b.value)} ${chart.unit}`).join("; ")}`}
    >
      {colours.ready ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart.bars} layout="vertical" margin={{ top: 4, right: 72, bottom: 4, left: 4 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={colours.violetDusk} />
                <stop offset="100%" stopColor={colours.twilightLilac} />
              </linearGradient>
            </defs>
            <XAxis
              type="number"
              scale={log ? "log" : "auto"}
              domain={log && domain ? domain : [0, "auto"]}
              ticks={log && domain ? powersOfTen(domain) : undefined}
              allowDataOverflow={log}
              tickFormatter={(v: number) => fmtCompact.format(v)}
              tick={{ fill: colours.starlight, fillOpacity: 0.55, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={150}
              tick={(props) => <BarTick {...props} colour={colours.starlight} maxChars={22} />}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: colours.starlight, fillOpacity: 0.04 }}
              content={(props) => <GlassTooltip bar={tooltipBar(props as TooltipProps)} unit={chart.unit} />}
            />
            <Bar
              dataKey="value"
              radius={[0, 999, 999, 0]}
              barSize={20}
              isAnimationActive={!reduced}
              animationDuration={260}
            >
              {chart.bars.map((bar) => (
                <Cell
                  key={`${bar.factId}-${bar.label}`}
                  fill={bar.highlight ? colours.lastLight : `url(#${gradientId})`}
                  fillOpacity={isReference(bar) ? 0.4 : 1}
                  stroke={isReference(bar) ? colours.twilightLilac : undefined}
                  strokeOpacity={0.7}
                  strokeDasharray={isReference(bar) ? "4 3" : undefined}
                />
              ))}
              <LabelList
                dataKey="value"
                position="right"
                formatter={(v: unknown) => `${fmt.format(Number(v))} ${chart.unit}`}
                style={{ fill: colours.starlight, fillOpacity: 0.75, fontSize: 11, fontFamily: "var(--font-geist-mono), monospace" }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : null}
    </div>
  );
}

// ---------- columns ----------

function ColumnBody({ chart, reduced }: { chart: Extract<Chart, { kind: "column" }>; reduced: boolean }) {
  const colours = useChartColours();
  const gradientId = `col-${useId().replace(/:/g, "")}`;
  return (
    <div
      style={{ height: 240 }}
      role="img"
      aria-label={`${chart.title}: ${chart.bars.map((b) => `${b.label} ${fmt.format(b.value)}`).join("; ")}`}
    >
      {colours.ready ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart.bars} margin={{ top: 22, right: 4, bottom: 4, left: 4 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor={colours.violetDusk} />
                <stop offset="100%" stopColor={colours.twilightLilac} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              interval={0}
              tick={{ fill: colours.starlight, fillOpacity: 0.55, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis hide domain={[0, "auto"]} />
            <Tooltip
              cursor={{ fill: colours.starlight, fillOpacity: 0.04 }}
              content={(props) => <GlassTooltip bar={tooltipBar(props as TooltipProps)} unit={chart.unit} />}
            />
            <Bar dataKey="value" radius={[999, 999, 4, 4]} maxBarSize={36} isAnimationActive={!reduced} animationDuration={260}>
              {chart.bars.map((bar) => (
                <Cell key={bar.label} fill={bar.highlight ? colours.lastLight : `url(#${gradientId})`} />
              ))}
              <LabelList
                dataKey="value"
                position="top"
                style={{ fill: colours.starlight, fillOpacity: 0.75, fontSize: 11, fontFamily: "var(--font-geist-mono), monospace" }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : null}
    </div>
  );
}

// ---------- donut ----------

function DonutBody({ chart, reduced }: { chart: Extract<Chart, { kind: "donut" }>; reduced: boolean }) {
  const colours = useChartColours();
  const total = chart.slices.reduce((n, s) => n + s.value, 0);
  const sliceColour = (s: ChartBar) => (s.highlight ? colours.lastLight : colours.violetDusk);
  const shown = chart.slices.filter((s) => s.value > 0);

  return (
    <div className="flex items-center gap-6 max-md:flex-col max-md:items-stretch">
      <div
        className="relative h-[200px] w-[200px] shrink-0 max-md:mx-auto"
        role="img"
        aria-label={`${chart.title}: ${chart.slices.map((s) => `${s.label} ${fmt.format(s.value)}`).join("; ")}`}
      >
        {colours.ready ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip content={(props) => <GlassTooltip bar={tooltipBar(props as TooltipProps)} unit={chart.unit} />} />
              <Pie
                data={shown}
                dataKey="value"
                nameKey="label"
                innerRadius="64%"
                outerRadius="94%"
                cornerRadius={8}
                paddingAngle={shown.length > 1 ? 3 : 0}
                stroke="none"
                isAnimationActive={!reduced}
                animationDuration={300}
              >
                {shown.map((s) => (
                  <Cell key={s.label} fill={sliceColour(s)} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        ) : null}
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <p className="font-sans text-[26px] leading-none font-medium">{fmt.format(total)}</p>
          <p className="font-mono mt-1 text-[10px] tracking-[0.1em] uppercase" style={{ color: muted(55) }}>
            {chart.unit}
          </p>
        </div>
      </div>
      <ul className="grid gap-2">
        {chart.slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5 text-[13px]">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: s.highlight ? "var(--last-light)" : "var(--violet-dusk)" }}
            />
            <span className="font-sans">{s.label}</span>
            <span className="font-mono ml-auto pl-4" style={{ color: muted(70) }}>
              {fmt.format(s.value)}
              {total > 0 ? ` · ${Math.round((s.value / total) * 100)}%` : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- altitude gauge ----------

function niceCeil(v: number) {
  const step = v > 500 ? 100 : 50;
  return Math.ceil(v / step) * step;
}

function GaugeBody({ chart }: { chart: Extract<Chart, { kind: "gauge" }> }) {
  const gradientId = `gauge-${useId().replace(/:/g, "")}`;
  const top = niceCeil(Math.max(chart.value, ...chart.refs.map((r) => r.value)) * 1.2);
  const W = 520;
  const H = 230;
  const pad = { top: 14, bottom: 26, left: 46, right: 12 };
  const y = (v: number) => pad.top + (1 - v / top) * (H - pad.top - pad.bottom);
  const ground = y(0);
  const ticks = Array.from({ length: 5 }, (_, i) => Math.round((top / 4) * i));
  const colX = pad.left + 70;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`${chart.label} ${fmt.format(chart.value)} ${chart.unit}; ${chart.refs
        .map((r) => `${r.label} ${fmt.format(r.value)} ${chart.unit}`)
        .join("; ")}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" style={{ stopColor: "var(--violet-dusk)" }} />
          <stop offset="100%" style={{ stopColor: "var(--twilight-lilac)" }} />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <text
          key={t}
          x={pad.left - 10}
          y={y(t) + 4}
          textAnchor="end"
          fontSize={11}
          fontFamily="var(--font-geist-mono), monospace"
          style={{ fill: muted(55) }}
        >
          {fmtCompact.format(t)} {t === 0 ? "" : chart.unit}
        </text>
      ))}
      {/* Earth's surface */}
      <line x1={pad.left} x2={W - pad.right} y1={ground} y2={ground} strokeWidth={1} style={{ stroke: muted(25) }} />
      <text x={W - pad.right} y={ground + 16} textAnchor="end" fontSize={10} fontFamily="var(--font-geist-mono), monospace" style={{ fill: muted(55) }}>
        SEA LEVEL
      </text>
      {/* column for the live value */}
      <rect x={colX} y={pad.top} width={34} height={ground - pad.top} rx={17} style={{ fill: muted(5) }} />
      <rect x={colX} y={y(chart.value)} width={34} height={ground - y(chart.value)} rx={17} fill={`url(#${gradientId})`} />
      <circle cx={colX + 17} cy={y(chart.value)} r={7} style={{ fill: "var(--last-light)" }} />
      <text x={colX + 50} y={y(chart.value) + 4} fontSize={13} fontFamily="var(--font-geist-sans), sans-serif" style={{ fill: "var(--last-light)" }}>
        {chart.label.replace(/^ISS: /, "ISS ")} · {fmt.format(chart.value)} {chart.unit}
      </text>
      {/* reference lines */}
      {chart.refs.map((r) => (
        <g key={r.factId}>
          <line
            x1={pad.left}
            x2={W - pad.right}
            y1={y(r.value)}
            y2={y(r.value)}
            strokeWidth={1}
            strokeDasharray="5 4"
            style={{ stroke: "var(--twilight-lilac)", opacity: 0.7 }}
          />
          <text x={colX + 50} y={y(r.value) - 6} fontSize={11} fontFamily="var(--font-geist-mono), monospace" style={{ fill: "var(--twilight-lilac)" }}>
            {r.label} · {fmt.format(r.value)} {chart.unit}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ---------- map ----------

function MapBody({ chart }: { chart: Extract<Chart, { kind: "iss-map" }> }) {
  return (
    <>
      <WorldMap
        now={{ lat: chart.lat, lon: chart.lon }}
        track={chart.track}
        label={`World map with the ISS at latitude ${fmt.format(chart.lat)}°, longitude ${fmt.format(chart.lon)}°${
          chart.track.length > 1 ? ", and its ground track for the last 90 minutes" : ""
        }`}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Chip label="Lat" value={`${fmt.format(chart.lat)}°`} />
        <Chip label="Lon" value={`${fmt.format(chart.lon)}°`} />
        <Chip label="Altitude" value={`${fmt.format(chart.altitudeKm)} km`} />
        <Chip label="Speed" value={`${fmt.format(chart.speedKmh)} km/h`} />
        {chart.track.length > 1 ? (
          <span className="font-mono inline-flex items-center gap-2 text-[11px]" style={{ color: muted(55) }}>
            <span aria-hidden="true" className="h-0.5 w-5 rounded-full" style={{ backgroundColor: "var(--horizon-pink)" }} />
            Last 90 min
          </span>
        ) : null}
      </div>
    </>
  );
}

// ---------- launch timeline ----------

function formatLaunchDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBD";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function TimelineBody({ chart }: { chart: Extract<Chart, { kind: "timeline" }> }) {
  return (
    <ol
      className="relative grid gap-4 max-md:grid-cols-1! max-md:gap-3"
      style={{ gridTemplateColumns: `repeat(${chart.items.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="absolute top-[5px] right-0 left-0 h-px max-md:hidden"
        style={{ backgroundColor: muted(20) }}
      />
      {chart.items.map((item: TimelineItem) => (
        <li key={`${item.factId}-${item.label}`} className="relative min-w-0 pt-5 max-md:pt-0 max-md:pl-6">
          <span
            aria-hidden="true"
            className="absolute top-0 left-0 h-[11px] w-[11px] rounded-full max-md:top-1"
            style={{ backgroundColor: item.isro ? "var(--last-light)" : "var(--violet-dusk)" }}
          />
          <p className="font-mono text-[11px]" style={{ color: muted(55) }}>
            {formatLaunchDate(item.date)}
          </p>
          <p className="font-sans mt-1 line-clamp-3 text-[13px] leading-snug" title={item.label}>
            {item.label}
          </p>
          {item.isro ? (
            <span
              className="font-mono mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] tracking-[0.1em]"
              style={{ color: "var(--last-light)", borderColor: "color-mix(in srgb, var(--last-light) 45%, transparent)" }}
            >
              ISRO
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

// ---------- image ----------

export function isApodImage(chart: Extract<Chart, { kind: "image" }>) {
  if (chart.mediaType === "video") return false;
  try {
    const u = new URL(chart.src);
    return u.protocol === "https:" && u.hostname === "apod.nasa.gov";
  } catch {
    return false;
  }
}

function ImageBody({ chart }: { chart: Extract<Chart, { kind: "image" }> }) {
  return (
    <>
      {isApodImage(chart) ? (
        <div
          className="relative aspect-[16/10] w-full overflow-hidden rounded-xl"
          style={{ backgroundColor: "color-mix(in srgb, var(--ink) 60%, transparent)" }}
        >
          <Image
            src={chart.src}
            alt={chart.caption || "NASA astronomy picture of the day"}
            fill
            sizes="(min-width: 1024px) 960px, 100vw"
            className="object-contain"
          />
        </div>
      ) : isHttps(chart.src) ? (
        <a
          href={chart.src}
          target="_blank"
          rel="noopener noreferrer"
          className="font-sans inline-flex items-center gap-1 underline decoration-dotted underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]"
          style={{ color: "var(--twilight-lilac)" }}
        >
          {chart.mediaType === "video" ? "Watch today's video ↗" : "Open today's picture ↗"}
        </a>
      ) : null}
      <p className="font-mono mt-3 text-[11px]" style={{ color: muted(55) }}>
        Credit · {chart.credit}
      </p>
    </>
  );
}

// ---------- full chart ----------

export function ChartView({ chart, reduced }: { chart: Chart; reduced: boolean }) {
  switch (chart.kind) {
    case "bar":
      return (
        <ChartFrame chart={chart} note={chart.scale === "log" ? "log (×10 per step)" : undefined}>
          <BarBody chart={chart} reduced={reduced} />
        </ChartFrame>
      );
    case "column":
      return (
        <ChartFrame chart={chart}>
          <ColumnBody chart={chart} reduced={reduced} />
        </ChartFrame>
      );
    case "donut":
      return (
        <ChartFrame chart={chart}>
          <DonutBody chart={chart} reduced={reduced} />
        </ChartFrame>
      );
    case "gauge":
      return (
        <ChartFrame chart={chart}>
          <GaugeBody chart={chart} />
        </ChartFrame>
      );
    case "iss-map":
      return (
        <ChartFrame chart={chart}>
          <MapBody chart={chart} />
        </ChartFrame>
      );
    case "timeline":
      return (
        <ChartFrame chart={chart}>
          <TimelineBody chart={chart} />
        </ChartFrame>
      );
    case "image":
      return (
        <ChartFrame chart={chart}>
          <ImageBody chart={chart} />
        </ChartFrame>
      );
  }
}

// ---------- preview thumbnails (plain SVG, no animation) ----------

function MiniBars({ bars, vertical, log }: { bars: ChartBar[]; vertical?: boolean; log?: boolean }) {
  const values = bars.map((b) => Math.max(b.value, 0));
  const scale = (v: number) => {
    if (log) {
      const [lo, hi] = logDomain(values.filter((x) => x > 0).length ? values : [1]);
      return v > 0 ? (Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)) : 0;
    }
    const max = Math.max(...values, 1);
    return v / max;
  };
  const n = bars.length;
  return (
    <svg viewBox="0 0 120 64" className="h-full w-full" aria-hidden="true">
      {bars.map((b, i) => {
        const f = Math.max(0.06, scale(b.value));
        const fill = b.highlight ? "var(--last-light)" : "var(--violet-dusk)";
        if (vertical) {
          const w = Math.min(12, 100 / n - 3);
          const x = 10 + i * (100 / n) + (100 / n - w) / 2;
          const h = f * 52;
          return <rect key={i} x={x} y={58 - h} width={w} height={h} rx={w / 2} style={{ fill }} />;
        }
        const h = Math.min(10, 52 / n - 4);
        const y = 6 + i * (52 / n) + (52 / n - h) / 2;
        return (
          <rect key={i} x={8} y={y} width={f * 104} height={h} rx={h / 2} style={{ fill, opacity: isReference(b) ? 0.45 : 1 }} />
        );
      })}
    </svg>
  );
}

function MiniDonut({ slices }: { slices: ChartBar[] }) {
  const total = slices.reduce((n, s) => n + s.value, 0) || 1;
  const r = 22;
  const c = 2 * Math.PI * r;
  const lengths = slices.map((s) => (s.value / total) * c);
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <svg viewBox="0 0 120 64" className="h-full w-full" aria-hidden="true">
      <g transform="rotate(-90 60 32)">
        {slices.map((s, i) => (
          <circle
            key={s.label}
            cx={60}
            cy={32}
            r={r}
            fill="none"
            strokeWidth={8}
            strokeDasharray={`${lengths[i]} ${c - lengths[i]}`}
            strokeDashoffset={-starts[i]}
            style={{ stroke: s.highlight ? "var(--last-light)" : "var(--violet-dusk)" }}
          />
        ))}
      </g>
    </svg>
  );
}

function MiniGauge() {
  return (
    <svg viewBox="0 0 120 64" className="h-full w-full" aria-hidden="true">
      <rect x={52} y={6} width={14} height={52} rx={7} style={{ fill: muted(8) }} />
      <rect x={52} y={14} width={14} height={44} rx={7} style={{ fill: "var(--violet-dusk)" }} />
      <circle cx={59} cy={14} r={4} style={{ fill: "var(--last-light)" }} />
      <line x1={20} x2={100} y1={48} y2={48} strokeDasharray="3 3" style={{ stroke: "var(--twilight-lilac)" }} />
    </svg>
  );
}

function MiniTimeline({ count }: { count: number }) {
  return (
    <svg viewBox="0 0 120 64" className="h-full w-full" aria-hidden="true">
      <line x1={10} x2={110} y1={32} y2={32} style={{ stroke: muted(25) }} />
      {Array.from({ length: Math.max(count, 1) }, (_, i) => (
        <circle key={i} cx={10 + (100 / Math.max(count - 1, 1)) * i} cy={32} r={4} style={{ fill: "var(--violet-dusk)" }} />
      ))}
    </svg>
  );
}

export function ChartPreview({ chart }: { chart: Chart }) {
  switch (chart.kind) {
    case "bar":
      return <MiniBars bars={chart.bars} log={chart.scale === "log"} />;
    case "column":
      return <MiniBars bars={chart.bars} vertical />;
    case "donut":
      return <MiniDonut slices={chart.slices} />;
    case "gauge":
      return <MiniGauge />;
    case "timeline":
      return <MiniTimeline count={chart.items.length} />;
    case "iss-map":
      return <WorldMap compact now={{ lat: chart.lat, lon: chart.lon }} track={chart.track} />;
    case "image":
      return isApodImage(chart) ? (
        <Image src={chart.src} alt="" fill sizes="200px" className="object-cover" />
      ) : (
        <MiniBars bars={[]} />
      );
  }
}
