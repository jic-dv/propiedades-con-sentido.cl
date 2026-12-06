"use client";

import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import Listbox, { type ListboxOption } from "@/shared/components/ui/listbox";
import NumberField from "@/shared/components/ui/number-field";
import { inputClass } from "@/shared/components/ui/input-class";

/** Envoltorio de un campo: etiqueta, ayuda y primer error. */
export function Field({
  id,
  label,
  hint,
  error,
  className = "",
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-ink text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error ? <p className="text-muted text-xs">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-danger text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const TONES = {
  blue: { chip: "bg-brand-blue", bar: "border-l-brand-blue", wash: "from-brand-blue/10" },
  green: { chip: "bg-brand-green", bar: "border-l-brand-green", wash: "from-brand-green/10" },
  orange: { chip: "bg-brand-orange", bar: "border-l-brand-orange", wash: "from-brand-orange/12" },
  pink: { chip: "bg-brand-pink", bar: "border-l-brand-pink", wash: "from-brand-pink/10" },
} as const;
export type GroupTone = keyof typeof TONES;

/** Tarjeta de un grupo de campos dentro de un paso, con icono de color y encabezado tenue. */
export function Group({
  title,
  description,
  icon: Icon,
  tone = "blue",
  children,
}: {
  title: string;
  description?: string;
  icon?: IconType;
  tone?: GroupTone;
  children: ReactNode;
}) {
  const t = TONES[tone];
  return (
    <section
      className={`border-line shadow-card hover:shadow-soft rounded-3xl border border-l-4 bg-white transition-shadow duration-300 ${t.bar}`}
    >
      <header
        className={`flex items-center gap-3 rounded-t-[1.4rem] bg-gradient-to-r ${t.wash} to-transparent px-5 py-4 sm:px-7`}
      >
        {Icon ? (
          <span
            className={`${t.chip} grid size-10 shrink-0 place-items-center rounded-2xl text-white shadow-md`}
          >
            <Icon aria-hidden="true" className="size-5" />
          </span>
        ) : null}
        <div className="flex flex-col">
          <h3 className="font-display text-ink text-xl">{title}</h3>
          {description ? <p className="text-muted text-sm">{description}</p> : null}
        </div>
      </header>
      <div className="flex flex-col gap-5 p-5 sm:p-7">{children}</div>
    </section>
  );
}

export function Grid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return (
    <div className={`grid gap-4 sm:grid-cols-2 ${cols === 3 ? "lg:grid-cols-3" : ""}`}>
      {children}
    </div>
  );
}

const NONE = "";

/** Selector con opcion "Sin especificar" para valores opcionales. */
export function SelectField({
  id,
  label,
  value,
  options,
  onChange,
  error,
  hint,
  className,
  required,
  placeholder,
}: {
  id: string;
  label: string;
  value: string | null;
  options: { value: string; label: string }[];
  onChange: (value: string | null) => void;
  error?: string;
  hint?: string;
  className?: string;
  /** Sin opcion de vaciar. */
  required?: boolean;
  placeholder?: string;
}) {
  const list: ListboxOption[] = required
    ? options
    : [{ value: NONE, label: "Sin especificar" }, ...options];
  return (
    <Field id={id} label={label} error={error} hint={hint} className={className}>
      <Listbox
        id={id}
        variant="field"
        label={label}
        value={value ?? NONE}
        options={list}
        placeholder={placeholder}
        invalid={Boolean(error)}
        onChange={(v) => onChange(v === NONE ? null : v)}
        className="w-full"
      />
    </Field>
  );
}

export function TextField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  placeholder,
  maxLength,
  className,
  inputMode,
}: {
  id: string;
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
  maxLength?: number;
  className?: string;
  inputMode?: "text" | "numeric";
}) {
  return (
    <Field id={id} label={label} error={error} hint={hint} className={className}>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        value={value ?? ""}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)}
        className={inputClass}
      />
    </Field>
  );
}

export function TextAreaField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  rows = 5,
  maxLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  rows?: number;
  maxLength?: number;
}) {
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} min-h-28 resize-y py-2.5`}
      />
    </Field>
  );
}

/** Numero con separador de miles (y decimales cuando se piden) en tiempo real. */
export function NumField({
  id,
  label,
  value,
  onChange,
  decimals = 0,
  error,
  hint,
  placeholder,
  suffix,
  className,
}: {
  id: string;
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  decimals?: number;
  error?: string;
  hint?: string;
  placeholder?: string;
  suffix?: string;
  className?: string;
}) {
  return (
    <Field id={id} label={label} error={error} hint={hint} className={className}>
      <div className="relative">
        <NumberField
          id={id}
          value={value ?? undefined}
          onChange={(v) => onChange(v ?? null)}
          decimals={decimals}
          placeholder={placeholder}
          className={`${inputClass} ${suffix ? "pr-12" : ""} ${error ? "border-danger" : ""}`}
        />
        {suffix ? (
          <span
            aria-hidden="true"
            className="text-muted pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm"
          >
            {suffix}
          </span>
        ) : null}
      </div>
    </Field>
  );
}

/** Entero corto sin separador de miles (anos, pisos). */
export function IntField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  placeholder,
  maxDigits = 4,
}: {
  id: string;
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
  maxDigits?: number;
}) {
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value === null ? "" : String(value)}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, maxDigits);
          onChange(digits === "" ? null : Number(digits));
        }}
        className={inputClass}
      />
    </Field>
  );
}

/**
 * Superficie con selector de unidad al lado (m² o ha). El valor siempre se guarda en m²; la unidad solo
 * cambia como se escribe y como se muestra en la ficha.
 */
export function AreaField({
  id,
  label,
  valueM2,
  unit,
  onChange,
  onUnit,
  error,
  hint,
}: {
  id: string;
  label: string;
  valueM2: number | null;
  unit: "m2" | "ha";
  onChange: (m2: number | null) => void;
  onUnit: (unit: "m2" | "ha") => void;
  error?: string;
  hint?: string;
}) {
  const ha = unit === "ha";
  const shown = valueM2 === null ? null : ha ? valueM2 / 10_000 : valueM2;
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <div
        className={`flex min-h-11 w-full items-center gap-1 rounded-xl border bg-white pr-1 shadow-[0_1px_2px_oklch(0.27_0.08_248.5/0.05)] transition-[border-color,box-shadow] duration-200 focus-within:shadow-[0_0_0_4px_oklch(0.626_0.171_248.5/0.18)] ${
          error
            ? "border-danger"
            : "border-line/90 hover:border-brand-blue/35 focus-within:border-brand-blue/60"
        }`}
      >
        <NumberField
          id={id}
          value={shown ?? undefined}
          onChange={(v) =>
            onChange(v === undefined ? null : ha ? Math.round(v * 10_000 * 100) / 100 : v)
          }
          decimals={ha ? 4 : 2}
          placeholder={ha ? "Ej. 1,5" : "Ej. 120"}
          bare
          className="text-ink placeholder:text-muted/70 h-11 min-w-0 flex-1 rounded-xl bg-transparent px-3.5 text-base outline-none focus-visible:outline-none"
        />
        <div
          role="group"
          aria-label={`Unidad de ${label.toLowerCase()}`}
          className="bg-surface-2 flex shrink-0 rounded-lg p-0.5"
        >
          {(["m2", "ha"] as const).map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={unit === u}
              onClick={() => onUnit(u)}
              className={`min-h-8 min-w-10 rounded-md px-2.5 text-sm font-medium transition-colors ${
                unit === u ? "bg-brand-blue text-white shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {u === "m2" ? "m²" : "ha"}
            </button>
          ))}
        </div>
      </div>
    </Field>
  );
}

/**
 * Porcentaje escrito libremente: solo acepta digitos, punto y coma (el resto se descarta al teclear).
 * El texto queda tal cual para que la validacion explique el error si el formato no calza.
 */
export function PercentField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
}: {
  id: string;
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  error?: string;
  hint?: string;
}) {
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={6}
          value={value ?? ""}
          placeholder="Ej. 8,5"
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            const clean = e.target.value.replace(/[^\d.,]/g, "");
            onChange(clean === "" ? null : clean);
          }}
          className={`${inputClass} pr-10 ${error ? "border-danger" : ""}`}
        />
        <span
          aria-hidden="true"
          className="text-muted pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm"
        >
          %
        </span>
      </div>
    </Field>
  );
}
