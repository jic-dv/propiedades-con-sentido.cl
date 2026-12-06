"use client";

import { LuCircleCheck } from "react-icons/lu";
import { STATUS_HELP, STATUS_LABEL, propertyStatuses } from "../constants";
import type { PropertyPayload } from "../payload";

/** Estado de la propiedad. Quien no puede publicar solo ve en que estado quedara. */
export default function StatusPicker({
  status,
  canPublish,
  onStatus,
}: {
  status: PropertyPayload["status"];
  canPublish: boolean;
  onStatus: (s: PropertyPayload["status"]) => void;
}) {
  if (!canPublish) {
    return (
      <p className="text-muted text-sm">
        La propiedad queda como {STATUS_LABEL[status].toLowerCase()}. Un administrador la activa
        cuando esté lista.
      </p>
    );
  }
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-muted mb-1 text-sm">
        Las propiedades activas se muestran en la web. Puedes cambiar el estado cuando quieras.
      </legend>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {propertyStatuses.map((s) => {
          const on = status === s;
          return (
            <label
              key={s}
              className={`flex cursor-pointer flex-col gap-1 rounded-2xl border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                on ? "border-accent bg-accent-soft" : "border-line hover:bg-surface-2 bg-white"
              }`}
            >
              <input
                type="radio"
                name="status"
                value={s}
                checked={on}
                onChange={() => onStatus(s)}
                className="sr-only"
              />
              <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                {STATUS_LABEL[s]}
                {on ? <LuCircleCheck aria-hidden="true" className="text-accent size-4" /> : null}
              </span>
              <span className="text-muted text-xs leading-snug">{STATUS_HELP[s]}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
