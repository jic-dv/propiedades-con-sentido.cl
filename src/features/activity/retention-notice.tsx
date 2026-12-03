import { LuInfo } from "react-icons/lu";

/** Aviso fijo: el registro de actividad se limpia cada mes. */
export default function RetentionNotice() {
  return (
    <p
      role="note"
      className="bg-surface-2 text-ink flex items-start gap-2 rounded-xl px-4 py-3 text-sm"
    >
      <LuInfo aria-hidden="true" className="text-accent mt-0.5 size-4 shrink-0" />
      <span>
        La actividad se elimina automáticamente cada mes. Toda la información de este registro se
        borra al cumplirse ese plazo.
      </span>
    </p>
  );
}
