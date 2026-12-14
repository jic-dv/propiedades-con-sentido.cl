"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { LuHistory } from "react-icons/lu";
import { buttonClasses } from "@/shared/components/ui/button";
import { browserStorage, draftKey, readDraft, removeDraft } from "./draft";

const subscribe = () => () => {};

/** En el listado: recuerda que hay una propiedad a medio crear en este equipo y permite retomarla. */
export default function DraftNotice({ userId }: { userId: string }) {
  const key = draftKey(userId);
  const [, refresh] = useState(0);
  // Se lee como texto: useSyncExternalStore exige un valor estable entre lecturas.
  const title = useSyncExternalStore(
    subscribe,
    () => {
      const d = readDraft(browserStorage(), key);
      return d ? d.payload.main.title.trim() || "(sin título)" : null;
    },
    () => null,
  );
  if (!title) return null;
  return (
    <div
      role="region"
      aria-label="Propiedad sin terminar"
      className="border-brand-blue/30 bg-accent-soft flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
    >
      <LuHistory aria-hidden="true" className="text-brand-blue-text size-6 shrink-0" />
      <p className="text-ink min-w-0 flex-1 text-sm">
        <strong>Tienes una propiedad sin terminar:</strong> {title}. Está guardada como borrador en
        este equipo.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            removeDraft(browserStorage(), key);
            refresh((n) => n + 1);
          }}
          className={buttonClasses("secondary")}
        >
          Descartar
        </button>
        <Link href="/panel/propiedades/nueva" className={buttonClasses("primary")}>
          Continuar
        </Link>
      </div>
    </div>
  );
}
