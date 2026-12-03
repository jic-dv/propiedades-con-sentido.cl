"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type DashboardData = {
  /** Fecha de hoy (AAAA-MM-DD) tomada en el servidor. */
  today: string;
  /** Clientes creados en los ultimos 90 dias; `web` = solicitud desde la ficha publica. */
  events: { d: string; web: boolean }[];
  propertyStatus: { key: string; label: string; count: number }[];
  propertyType: { key: string; label: string; count: number }[];
  propertyOperation: { key: string; label: string; count: number }[];
  clientStatus: { key: string; label: string; count: number }[];
  showProperties: boolean;
  showClients: boolean;
};

const PALETTE = [
  "var(--color-brand-blue)",
  "var(--color-brand-green)",
  "var(--color-brand-orange)",
  "var(--color-brand-pink)",
  "var(--color-accent)",
  "oklch(0.7 0.05 248.5)",
];
const RANGES = [7, 30, 90] as const;

function Card({
  title,
  subtitle,
  actions,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`border-line shadow-card flex flex-col gap-4 rounded-3xl border bg-white p-5 ${className}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-ink text-xl">{title}</h2>
          {subtitle ? <p className="text-muted text-sm">{subtitle}</p> : null}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}

function Tabs<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="bg-surface-2 flex gap-1 rounded-full p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition-all duration-200 ${
            value === o.value ? "bg-brand-blue text-white shadow-md" : "text-muted hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function addDays(iso: string, delta: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Actividad por dia: barras de clientes nuevos y linea de solicitudes web, con tooltip al pasar el cursor. */
function ActivityChart({ data }: { data: DashboardData }) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const [show, setShow] = useState({ all: true, web: true });
  const [hover, setHover] = useState<number | null>(null);

  const days = useMemo(() => {
    const list: { d: string; all: number; web: number }[] = [];
    for (let i = range - 1; i >= 0; i--) list.push({ d: addDays(data.today, -i), all: 0, web: 0 });
    const index = new Map(list.map((x, i) => [x.d, i]));
    for (const e of data.events) {
      const i = index.get(e.d);
      const row = i === undefined ? undefined : list[i];
      if (!row) continue;
      row.all += 1;
      if (e.web) row.web += 1;
    }
    return list;
  }, [data, range]);

  const W = 640;
  const H = 220;
  const pad = { l: 28, r: 8, t: 10, b: 24 };
  const max = Math.max(1, ...days.map((x) => Math.max(show.all ? x.all : 0, show.web ? x.web : 0)));
  const nice = Math.max(2, Math.ceil(max / 2) * 2);
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const step = iw / days.length;
  const x = (i: number) => pad.l + step * i + step / 2;
  const y = (v: number) => pad.t + ih - (v / nice) * ih;
  const line = days
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(p.web).toFixed(1)}`)
    .join(" ");
  const totals = days.reduce((a, p) => ({ all: a.all + p.all, web: a.web + p.web }), {
    all: 0,
    web: 0,
  });
  const h = hover === null ? null : days[hover];

  return (
    <Card
      title="Actividad"
      subtitle={`${totals.all} clientes nuevos y ${totals.web} solicitudes en los últimos ${range} días`}
      className="lg:col-span-2"
      actions={
        <Tabs
          label="Periodo"
          value={range}
          onChange={setRange}
          options={RANGES.map((r) => ({ value: r, label: `${r} días` }))}
        />
      }
    >
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "Clientes nuevos", PALETTE[0]],
            ["web", "Solicitudes web", PALETTE[2]],
          ] as const
        ).map(([k, label, color]) => (
          <button
            key={k}
            type="button"
            aria-pressed={show[k]}
            onClick={() => setShow((s) => ({ ...s, [k]: !s[k] }))}
            className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors ${
              show[k]
                ? "border-line text-ink bg-white"
                : "border-line text-muted bg-surface-2 line-through"
            }`}
          >
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full"
              style={{ background: color }}
            />
            {label}
          </button>
        ))}
      </div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Gráfico de actividad diaria de los últimos ${range} días`}
          className="w-full"
          onPointerLeave={() => setHover(null)}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            const i = Math.floor((px - pad.l) / step);
            setHover(i >= 0 && i < days.length ? i : null);
          }}
        >
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line
                x1={pad.l}
                x2={W - pad.r}
                y1={y(nice * t)}
                y2={y(nice * t)}
                stroke="var(--color-line)"
                strokeDasharray={t === 0 ? undefined : "3 4"}
              />
              <text
                x={pad.l - 6}
                y={y(nice * t) + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--color-muted)"
              >
                {nice * t}
              </text>
            </g>
          ))}
          {show.all
            ? days.map((p, i) => (
                <rect
                  key={p.d}
                  x={x(i) - Math.max(1.5, step * 0.32)}
                  width={Math.max(3, step * 0.64)}
                  y={y(p.all)}
                  height={Math.max(0, y(0) - y(p.all))}
                  rx={Math.min(4, step * 0.3)}
                  fill={PALETTE[0]}
                  opacity={hover === null || hover === i ? 0.95 : 0.45}
                  style={{ transition: "opacity 150ms, height 300ms, y 300ms" }}
                />
              ))
            : null}
          {show.web ? (
            <>
              <path
                d={line}
                fill="none"
                stroke={PALETTE[2]}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {days.map((p, i) =>
                p.web > 0 ? (
                  <circle
                    key={p.d}
                    cx={x(i)}
                    cy={y(p.web)}
                    r={hover === i ? 5 : 3}
                    fill="white"
                    stroke={PALETTE[2]}
                    strokeWidth="2"
                  />
                ) : null,
              )}
            </>
          ) : null}
          {hover !== null ? (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={pad.t}
              y2={H - pad.b}
              stroke="var(--color-accent)"
              strokeOpacity="0.25"
            />
          ) : null}
          {[0, Math.floor((days.length - 1) / 2), days.length - 1].map((i) => (
            <text
              key={i}
              x={x(i)}
              y={H - 6}
              textAnchor="middle"
              fontSize="10"
              fill="var(--color-muted)"
            >
              {new Date(`${days[i]?.d}T00:00:00Z`).toLocaleDateString("es-CL", {
                day: "numeric",
                month: "short",
                timeZone: "UTC",
              })}
            </text>
          ))}
        </svg>
        {h ? (
          <div
            role="status"
            className="bg-accent pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl px-3 py-2 text-xs text-white shadow-lg"
            style={{ left: `${(x(hover ?? 0) / W) * 100}%` }}
          >
            <p className="font-semibold">
              {new Date(`${h.d}T00:00:00Z`).toLocaleDateString("es-CL", {
                day: "numeric",
                month: "long",
                timeZone: "UTC",
              })}
            </p>
            <p>{h.all} clientes nuevos</p>
            <p>{h.web} solicitudes web</p>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

/** Dona con la distribucion; la leyenda resalta cada porcion y enlaza al listado filtrado. */
function Donut({
  title,
  items,
  hrefFor,
}: {
  title: string;
  items: DashboardData["propertyStatus"];
  hrefFor: (key: string) => string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const total = items.reduce((a, b) => a + b.count, 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const current = items.find((i) => i.key === active);
  return (
    <Card title={title} subtitle={`${total} en total`}>
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <svg
          viewBox="0 0 140 140"
          role="img"
          aria-label={title}
          className="size-40 shrink-0 -rotate-90"
        >
          <circle
            cx="70"
            cy="70"
            r={R}
            fill="none"
            stroke="var(--color-surface-2)"
            strokeWidth="18"
          />
          {total > 0
            ? items.map((it, i) => {
                const len = (it.count / total) * C;
                const seg = (
                  <circle
                    key={it.key}
                    cx="70"
                    cy="70"
                    r={R}
                    fill="none"
                    stroke={PALETTE[i % PALETTE.length]}
                    strokeWidth={active === it.key ? 22 : 18}
                    strokeDasharray={`${len} ${C - len}`}
                    strokeDashoffset={-offset}
                    opacity={active === null || active === it.key ? 1 : 0.35}
                    style={{ transition: "stroke-width 200ms, opacity 200ms" }}
                    onPointerEnter={() => setActive(it.key)}
                    onPointerLeave={() => setActive(null)}
                  />
                );
                offset += len;
                return it.count > 0 ? seg : null;
              })
            : null}
          <g className="origin-center rotate-90">
            <text
              x="70"
              y="68"
              textAnchor="middle"
              fontSize="22"
              fontWeight="600"
              fill="var(--color-ink)"
            >
              {current ? current.count : total}
            </text>
            <text x="70" y="84" textAnchor="middle" fontSize="9" fill="var(--color-muted)">
              {current ? current.label : "Total"}
            </text>
          </g>
        </svg>
        <ul className="grid w-full flex-1 gap-1">
          {items.map((it, i) => (
            <li key={it.key}>
              <Link
                href={hrefFor(it.key)}
                onPointerEnter={() => setActive(it.key)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(it.key)}
                onBlur={() => setActive(null)}
                className="hover:bg-surface-2 flex min-h-9 items-center gap-2.5 rounded-xl px-2 text-sm transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="size-3 rounded-full"
                  style={{ background: PALETTE[i % PALETTE.length] }}
                />
                <span className="flex-1">{it.label}</span>
                <span className="text-ink font-semibold tabular-nums">{it.count}</span>
                <span className="text-muted w-10 text-right text-xs tabular-nums">
                  {total ? Math.round((it.count / total) * 100) : 0}%
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function Bars({
  title,
  subtitle,
  items,
  actions,
  color = PALETTE[0],
}: {
  title: string;
  subtitle?: string;
  items: DashboardData["propertyType"];
  actions?: React.ReactNode;
  color?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  const total = items.reduce((a, b) => a + b.count, 0);
  const rows = items.filter((i) => i.count > 0);
  return (
    <Card title={title} subtitle={subtitle} actions={actions}>
      {rows.length === 0 ? (
        <p className="text-muted text-sm">Aún no hay datos.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {rows.map((it) => (
            <li key={it.key} className="group flex items-center gap-3 text-sm">
              <span className="text-ink w-32 shrink-0 truncate">{it.label}</span>
              <span className="bg-surface-2 relative h-6 flex-1 overflow-hidden rounded-full">
                <span
                  className="absolute inset-y-0 left-0 rounded-full transition-[width,filter] duration-500 group-hover:brightness-110"
                  style={{ width: `${(it.count / max) * 100}%`, background: color }}
                />
              </span>
              <span className="w-16 text-right tabular-nums">
                <strong>{it.count}</strong>{" "}
                <span className="text-muted text-xs">
                  {total ? Math.round((it.count / total) * 100) : 0}%
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function DashboardCharts({ data }: { data: DashboardData }) {
  const [by, setBy] = useState<"type" | "operation">("type");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {data.showClients ? <ActivityChart data={data} /> : null}
      {data.showProperties ? (
        <Donut
          title="Propiedades por estado"
          items={data.propertyStatus}
          hrefFor={(k) => `/panel/propiedades?estado=${k}`}
        />
      ) : null}
      {data.showClients ? (
        <Donut
          title="Clientes por estado"
          items={data.clientStatus}
          hrefFor={(k) => `/panel/clientes?estado=${k}`}
        />
      ) : null}
      {data.showProperties ? (
        <Bars
          title={by === "type" ? "Propiedades por tipo" : "Propiedades por operación"}
          subtitle="Cambia la vista con las pestañas"
          items={by === "type" ? data.propertyType : data.propertyOperation}
          color={by === "type" ? PALETTE[0] : PALETTE[1]}
          actions={
            <Tabs
              label="Agrupar por"
              value={by}
              onChange={setBy}
              options={[
                { value: "type", label: "Tipo" },
                { value: "operation", label: "Operación" },
              ]}
            />
          }
        />
      ) : null}
    </div>
  );
}
