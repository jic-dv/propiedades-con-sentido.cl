"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { LuCircleCheck, LuCircleX, LuTriangleAlert, LuX } from "react-icons/lu";

export type ToastTone = "success" | "error" | "warning";
export type ToastInput = {
  tone: ToastTone;
  title?: string;
  message?: string;
  items?: string[];
  /** Dos avisos con la misma clave no se repiten mientras el primero siga visible. */
  key?: string;
  /** Enlace de ayuda dentro del aviso. */
  link?: { label: string; href: string };
};
type ToastItem = ToastInput & { id: number; key: string };

const DURATION = 5500;
const MAX_VISIBLE = 3;
const EASE = [0.22, 1, 0.36, 1] as const;

const STYLES: Record<
  ToastTone,
  { icon: typeof LuCircleCheck; chip: string; bar: string; title: string }
> = {
  success: { icon: LuCircleCheck, chip: "bg-ok-soft text-ok", bar: "bg-ok", title: "Listo" },
  error: {
    icon: LuCircleX,
    chip: "bg-danger-soft text-danger",
    bar: "bg-danger",
    title: "No se pudo completar",
  },
  warning: {
    icon: LuTriangleAlert,
    chip: "bg-warn-soft text-warn",
    bar: "bg-warn",
    title: "Atención",
  },
};

const Ctx = createContext<{ notify: (t: ToastInput) => void } | null>(null);

/** Avisos de exito, error y advertencia. Disponible en todo el sitio; en el panel y en la web publica. */
export function useToast() {
  const ctx = useContext(Ctx);
  return useMemo(() => ctx ?? { notify: () => undefined }, [ctx]);
}

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    const t = timers.current.get(id);
    if (t) clearTimeout(t);
    timers.current.delete(id);
    setItems((list) => list.filter((x) => x.id !== id));
  }, []);

  const notify = useCallback(
    (input: ToastInput) => {
      const key =
        input.key ??
        `${input.tone}|${input.title ?? ""}|${input.message ?? ""}|${(input.items ?? []).join("|")}`;
      setItems((list) => {
        // Mismo aviso ya visible: no se vuelve a mostrar ni se apila.
        if (list.some((x) => x.key === key)) return list;
        const id = ++seq.current;
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), DURATION),
        );
        return [...list, { ...input, id, key }].slice(-MAX_VISIBLE);
      });
    },
    [dismiss],
  );

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => clearTimeout(t));
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-4 right-4 left-4 z-[1100] flex flex-col items-center gap-3 sm:left-auto sm:items-end"
      >
        <AnimatePresence initial={false}>
          {items.map((t) => {
            const s = STYLES[t.tone];
            const Icon = s.icon;
            return (
              <motion.div
                key={t.id}
                layout
                role={t.tone === "error" ? "alert" : "status"}
                initial={{ opacity: 0, x: 40, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.97 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="shadow-soft border-line pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl border bg-white"
              >
                <div className="flex items-start gap-3 p-4">
                  <span
                    className={`${s.chip} grid size-9 shrink-0 place-items-center rounded-full`}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-ink text-sm font-semibold">{t.title ?? s.title}</p>
                    {t.message ? <p className="text-muted mt-0.5 text-sm">{t.message}</p> : null}
                    {t.link ? (
                      <Link
                        href={t.link.href}
                        onClick={() => dismiss(t.id)}
                        className="text-brand-blue-text mt-1.5 inline-block text-sm font-semibold underline underline-offset-2"
                      >
                        {t.link.label}
                      </Link>
                    ) : null}
                    {t.items?.length ? (
                      <ul className="text-muted mt-1 flex flex-col gap-0.5 text-xs">
                        {t.items.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(t.id)}
                    aria-label="Cerrar aviso"
                    className="text-muted hover:bg-surface-2 grid size-8 shrink-0 place-items-center rounded-full transition-colors"
                  >
                    <LuX aria-hidden="true" className="size-4" />
                  </button>
                </div>
                <span
                  aria-hidden="true"
                  className={`${s.bar} absolute bottom-0 left-0 h-1 w-full origin-left motion-safe:animate-[toast-drain_var(--toast-ms)_linear_forwards]`}
                  style={{ ["--toast-ms" as string]: `${DURATION}ms` }}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
