"use client";

import { useActionState, useState } from "react";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import { inputClass } from "@/shared/components/ui/input-class";
import SelectInput from "@/shared/components/ui/select-input";
import type { FormState } from "@/shared/types/form-state";
import { createSlotsAction } from "./actions";
import { HORIZON_DAYS, SLOT_MINUTES, WEEKDAYS } from "./time";

const initial: FormState = { ok: false };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Dias de la semana (0 = domingo) que ocurren al menos una vez entre dos fechas "YYYY-MM-DD", ambas incluidas. */
function weekdaysInRange(from: string, to: string): Set<number> {
  const out = new Set<number>();
  if (!ISO.test(from) || !ISO.test(to) || to < from) return out;
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  for (let d = start; d <= end && out.size < 7; d = new Date(d.getTime() + 86_400_000)) {
    out.add(d.getUTCDay());
  }
  return out;
}

/** Publica el calendario: dias de la semana, rango de fechas (hasta un mes), horario y duracion de cada visita. */
export default function CalendarForm({
  ownerId,
  today,
  last,
}: {
  ownerId?: string;
  today: string;
  last: string;
}) {
  const [state, action] = useActionState(createSlotsAction, initial);
  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};
  const [from, setFrom] = useState(v.from ?? today);
  const [to, setTo] = useState(v.to ?? last);
  const [picked, setPicked] = useState<number[]>(
    (v.weekdays ?? "1,2,3,4,5").split(",").map(Number),
  );
  // Solo se pueden elegir los dias de la semana que existen dentro del rango: de lunes a miercoles habilita 3.
  const available = weekdaysInRange(from, to);
  const toggle = (day: number, on: boolean) =>
    setPicked((cur) => (on ? [...new Set([...cur, day])] : cur.filter((d) => d !== day)));
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      {ownerId ? <input type="hidden" name="ownerId" value={ownerId} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="from" className="text-sm font-medium">
            Desde
          </label>
          <input
            id="from"
            name="from"
            type="date"
            min={today}
            max={last}
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              if (to < e.target.value) setTo(e.target.value);
            }}
            className={inputClass}
          />
          {err.from ? <p className="text-danger text-sm">{err.from[0]}</p> : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="to" className="text-sm font-medium">
            Hasta
          </label>
          <input
            id="to"
            name="to"
            type="date"
            min={from > today ? from : today}
            max={last}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={inputClass}
          />
          {err.to ? <p className="text-danger text-sm">{err.to[0]}</p> : null}
        </div>
      </div>
      <p className="text-muted -mt-2 text-xs">
        El calendario abarca como máximo {HORIZON_DAYS} días desde hoy. Pasado ese plazo, vuelve a
        crearlo.
      </p>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Días de la semana</legend>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => {
            const enabled = available.has(d.value);
            return (
              <label
                key={d.value}
                className={enabled ? "cursor-pointer" : "cursor-not-allowed opacity-40"}
              >
                <input
                  type="checkbox"
                  name="weekdays"
                  value={d.value}
                  disabled={!enabled}
                  checked={enabled && picked.includes(d.value)}
                  onChange={(e) => toggle(d.value, e.target.checked)}
                  className="peer sr-only"
                />
                <span className="border-line peer-checked:border-brand-blue-text peer-checked:bg-brand-blue-text peer-focus-visible:outline-accent inline-flex min-h-10 min-w-14 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors peer-checked:text-white peer-focus-visible:outline-2">
                  {d.short}
                  <span className="sr-only"> ({d.label})</span>
                </span>
              </label>
            );
          })}
        </div>
        <p className="text-muted text-xs">
          Solo se habilitan los días que caen dentro de las fechas elegidas.
        </p>
        {err.weekdays ? <p className="text-danger text-sm">{err.weekdays[0]}</p> : null}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="start" className="text-sm font-medium">
            Desde las
          </label>
          <input
            id="start"
            name="start"
            type="time"
            defaultValue={v.start ?? "09:00"}
            className={inputClass}
          />
          {err.start ? <p className="text-danger text-sm">{err.start[0]}</p> : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="end" className="text-sm font-medium">
            Hasta las
          </label>
          <input
            id="end"
            name="end"
            type="time"
            defaultValue={v.end ?? "18:00"}
            className={inputClass}
          />
          {err.end ? <p className="text-danger text-sm">{err.end[0]}</p> : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="minutes" className="text-sm font-medium">
            Duración de cada visita
          </label>
          <SelectInput
            id="minutes"
            name="minutes"
            defaultValue={v.minutes ?? "60"}
            className="w-full"
            options={SLOT_MINUTES.map((m) => ({ value: String(m), label: `${m} minutos` }))}
          />
          {err.minutes ? <p className="text-danger text-sm">{err.minutes[0]}</p> : null}
        </div>
      </div>
      <div>
        <SubmitButton pendingLabel="Publicando...">Publicar horarios</SubmitButton>
      </div>
    </form>
  );
}
