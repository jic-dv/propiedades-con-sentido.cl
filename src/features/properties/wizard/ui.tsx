"use client";

import type { ReactNode } from "react";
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

/** Tarjeta de un grupo de campos dentro de un paso. */
export function Group({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-line shadow-card flex flex-col gap-5 rounded-3xl border bg-white p-5 sm:p-7">
      <header className="flex flex-col gap-1">
        <h3 className="font-display text-ink text-xl">{title}</h3>
        {description ? <p className="text-muted text-sm">{description}</p> : null}
      </header>
      {children}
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
