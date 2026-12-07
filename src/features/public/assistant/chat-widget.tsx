"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import {
  LuArrowRight,
  LuBuilding2,
  LuMapPin,
  LuMessageCircle,
  LuPhone,
  LuSend,
  LuUserRound,
  LuX,
} from "react-icons/lu";
import { BrandMark } from "../brand-logo";
import {
  EMPTY_CONTEXT,
  formatPrice,
  greeting,
  nextContext,
  propertySummary,
  respond,
  type Action,
  type Context,
  type KbProperty,
  type Knowledge,
} from "./engine";
import ChatLeadForm, { type LeadRequest } from "./lead-form";

type Message = { id: number; from: "bot" | "user"; text: string; actions?: Action[] };

let kbPromise: Promise<Knowledge | null> | null = null;
/** La base de conocimiento se pide una sola vez, recien al abrir el chat. */
function loadKnowledge(): Promise<Knowledge | null> {
  kbPromise ??= fetch("/api/asistente")
    .then((r) => (r.ok ? (r.json() as Promise<Knowledge>) : null))
    .catch(() => null);
  return kbPromise;
}

const FALLBACK_KB: Knowledge = {
  properties: [],
  team: [],
  communes: [],
  contact: { email: "", phone: "", address: "" },
  director: { name: "Marcela Espinoza", role: "Directora de Propiedades con Sentido" },
  services: [],
  faqs: [],
  rates: { uf: null, usd: null },
};

function PropertyCard({
  p,
  onLead,
  onNavigate,
}: {
  p: KbProperty;
  onLead: (req: Omit<LeadRequest, "message">) => void;
  onNavigate: () => void;
}) {
  const base = {
    topic: "propiedad" as const,
    propertyId: p.id,
    propertyTitle: p.title,
    broker: p.broker,
  };
  return (
    <article
      aria-label={p.title}
      className="border-line flex flex-col gap-2 rounded-2xl border bg-white p-3 shadow-sm"
    >
      <div className="flex items-start gap-2.5">
        <span className="bg-accent-soft text-brand-blue-text grid size-9 shrink-0 place-items-center rounded-xl">
          <LuBuilding2 aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0">
          <Link
            href={`/propiedades/${p.slug}`}
            title={p.title}
            onClick={onNavigate}
            className="text-ink line-clamp-2 text-sm leading-snug font-semibold underline-offset-4 hover:underline"
          >
            {p.title}
          </Link>
          <p className="text-muted mt-0.5 text-xs">{propertySummary(p)}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="bg-brand-blue-text rounded-full px-2.5 py-1 font-semibold text-white">
          {formatPrice(p.price, p.currency)}
        </span>
        {p.commune ? (
          <span className="text-muted inline-flex items-center gap-1">
            <LuMapPin aria-hidden="true" className="size-3.5" />
            {p.commune}
          </span>
        ) : null}
        {p.broker ? (
          <span className="text-muted inline-flex items-center gap-1">
            <LuUserRound aria-hidden="true" className="size-3.5" />
            {p.broker}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onLead({ ...base, channel: "whatsapp" })}
          className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[oklch(0.52_0.14_150)] px-3 text-xs font-semibold whitespace-nowrap text-white transition-[filter] hover:brightness-110"
        >
          <FaWhatsapp aria-hidden="true" className="size-3.5" />
          Contactar ejecutivo
        </button>
        <button
          type="button"
          onClick={() => onLead({ ...base, channel: "mensaje" })}
          className="border-line text-ink hover:bg-surface-2 inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold whitespace-nowrap transition-colors"
        >
          <LuPhone aria-hidden="true" className="size-3.5" />
          Que me llamen
        </button>
      </div>
    </article>
  );
}

export default function ChatWidget({ greeting: hello }: { greeting: string }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [kb, setKb] = useState<Knowledge | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [lead, setLead] = useState<LeadRequest | null>(null);
  const ctx = useRef<Context>(EMPTY_CONTEXT);
  const lastQuestion = useRef("");
  const nextId = useRef(1);
  const reduce = useReducedMotion();
  const panelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const push = useCallback((m: Omit<Message, "id">) => {
    setMessages((list) => [...list, { ...m, id: nextId.current++ }]);
  }, []);

  // Al abrir por primera vez: se carga lo que sabe el asistente y saluda con las opciones de inicio.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    void loadKnowledge().then((data) => {
      if (!alive) return;
      setKb(data ?? FALLBACK_KB);
      setMessages((list) => {
        if (list.length > 0) return list;
        const r = greeting(data, hello);
        return [{ id: nextId.current++, from: "bot", text: r.text, actions: r.actions }];
      });
    });
    return () => {
      alive = false;
    };
  }, [open, hello]);

  useEffect(() => {
    if (!open) return;
    if (!lead) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, lead]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing, lead]);

  const ask = (text: string) => {
    const question = text.trim().slice(0, 300);
    if (!question || typing || !kb) return;
    lastQuestion.current = question;
    push({ from: "user", text: question });
    setInput("");
    setLead(null);
    setTyping(true);
    const reply = respond(question, kb, ctx.current);
    ctx.current = nextContext(reply, ctx.current);
    // Pausa breve para que la respuesta se lea como conversacion y no como un salto.
    setTimeout(
      () => {
        push({ from: "bot", text: reply.text, actions: reply.actions });
        setTyping(false);
      },
      reduce ? 0 : 450,
    );
  };

  const openLead = (req: Omit<LeadRequest, "message">) => {
    const p = req.propertyId ? kb?.properties.find((x) => x.id === req.propertyId) : undefined;
    setLead({
      ...req,
      propertyTitle: req.propertyTitle ?? p?.title,
      broker: req.broker ?? p?.broker ?? null,
      message: lastQuestion.current,
    });
  };

  const onLeadDone = useCallback(
    (result: { message: string; url?: string }) => {
      setLead(null);
      if (result.url) {
        const win = window.open(result.url, "_blank", "noopener,noreferrer");
        push({
          from: "bot",
          text: win
            ? `${result.message} Abrimos el chat en otra pestaña. ¿Te ayudo con algo más?`
            : `${result.message} Toca el botón para abrir el chat.`,
          actions: [{ kind: "link", label: "Abrir WhatsApp", href: result.url }],
        });
      } else {
        push({ from: "bot", text: `${result.message} ¿Te ayudo con algo más?`, actions: [] });
      }
    },
    [push],
  );

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const renderActions = (m: Message, last: boolean) => {
    const actions = m.actions ?? [];
    const cardIds = new Set(actions.flatMap((a) => (a.kind === "property" ? [a.property.id] : [])));
    const cards = actions.filter((a) => a.kind === "property");
    // Las acciones de contacto de una propiedad ya van en su tarjeta: no se repiten como botones sueltos.
    const buttons = actions.filter(
      (a) =>
        a.kind !== "property" && !(a.kind === "lead" && a.propertyId && cardIds.has(a.propertyId)),
    );
    return (
      <>
        {cards.map((a) =>
          a.kind === "property" ? (
            <PropertyCard
              key={a.property.id}
              p={a.property}
              onLead={openLead}
              onNavigate={() => setOpen(false)}
            />
          ) : null,
        )}
        {buttons.length ? (
          <div className="flex flex-wrap gap-2">
            {buttons.map((a, i) => {
              if (a.kind === "link") {
                const external = a.href.startsWith("http");
                return external ? (
                  <a
                    key={i}
                    href={a.href}
                    title={a.label}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[oklch(0.52_0.14_150)] px-3.5 text-xs font-semibold text-white"
                  >
                    <FaWhatsapp aria-hidden="true" className="size-3.5" />
                    {a.label}
                  </a>
                ) : (
                  <Link
                    key={i}
                    href={a.href}
                    title={a.label}
                    onClick={() => setOpen(false)}
                    className="text-brand-blue-text border-line hover:border-accent inline-flex min-h-9 items-center gap-1 rounded-full border bg-white px-3.5 text-xs font-semibold transition-colors"
                  >
                    {a.label}
                    <LuArrowRight aria-hidden="true" className="size-3.5" />
                  </Link>
                );
              }
              if (a.kind === "lead")
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!last}
                    onClick={() => openLead(a)}
                    className="bg-brand-blue-text hover:bg-accent inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white transition-colors disabled:opacity-60"
                  >
                    {a.channel === "whatsapp" ? (
                      <FaWhatsapp aria-hidden="true" className="size-3.5" />
                    ) : (
                      <LuPhone aria-hidden="true" className="size-3.5" />
                    )}
                    {a.label}
                  </button>
                );
              if (a.kind === "quick")
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!last}
                    onClick={() => ask(a.text ?? a.label)}
                    className="border-line text-ink hover:border-accent rounded-full border bg-white px-3 py-1.5 text-left text-xs font-medium transition-colors disabled:hidden"
                  >
                    {a.label}
                  </button>
                );
              return null;
            })}
          </div>
        ) : null}
      </>
    );
  };

  return (
    <>
      <AnimatePresence>
        {open ? (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label="Asistente virtual"
            // Aparece desde el boton: sube, crece y se aclara con la misma curva suave del resto del sitio.
            style={{ transformOrigin: "bottom right" }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: reduce ? 0.01 : 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="shadow-soft border-line fixed inset-x-3 top-3 bottom-24 z-50 flex flex-col overflow-hidden rounded-3xl border bg-white sm:inset-x-auto sm:top-auto sm:right-4 sm:z-40 sm:h-[min(40rem,calc(100dvh-8rem))] sm:w-[min(26rem,calc(100vw-2rem))] sm:rounded-[1.75rem]"
          >
            <div className="from-accent bg-gradient-to-br to-[oklch(0.38_0.11_248.5)] px-4 py-3 text-white sm:px-5 sm:py-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white sm:size-11">
                  <BrandMark className="size-8" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg leading-tight">Asistente virtual</p>
                  <p className="truncate text-xs text-white/80">
                    Propiedades con Sentido · responde al instante
                  </p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Cerrar asistente"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/15"
                >
                  <LuX aria-hidden="true" className="size-5" />
                </button>
              </div>
            </div>

            <div
              ref={logRef}
              role="log"
              aria-live="polite"
              aria-busy={!kb}
              className="bg-surface flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4 sm:py-4"
            >
              {!kb ? (
                <p className="text-muted self-start text-xs">Cargando el asistente...</p>
              ) : null}
              {messages.map((m, i) => (
                <div
                  key={m.id}
                  className={`flex flex-col gap-2 ${m.from === "bot" ? "self-start" : "self-end"} max-w-[92%]`}
                >
                  <p
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      m.from === "bot"
                        ? "text-ink border-line rounded-bl-md border bg-white shadow-sm"
                        : "bg-accent rounded-br-md text-white"
                    }`}
                  >
                    {m.text}
                  </p>
                  {m.from === "bot" ? renderActions(m, i === messages.length - 1) : null}
                </div>
              ))}
              {typing ? (
                <p
                  className="text-muted self-start text-xs"
                  aria-label="El asistente está escribiendo"
                >
                  Escribiendo...
                </p>
              ) : null}
              {lead ? (
                <ChatLeadForm request={lead} onCancel={() => setLead(null)} onDone={onLeadDone} />
              ) : null}
            </div>

            {lead ? null : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  ask(input);
                }}
                className="border-line flex items-center gap-2 border-t bg-white p-2.5 sm:p-3"
              >
                <label htmlFor={`${panelId}-input`} className="sr-only">
                  Escribe tu pregunta
                </label>
                <input
                  id={`${panelId}-input`}
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={300}
                  autoComplete="off"
                  placeholder="Ej: casa en venta en La Florida"
                  className="border-line focus:border-accent min-h-11 min-w-0 flex-1 rounded-full border bg-white px-4 text-base outline-none sm:text-sm"
                />
                <button
                  type="submit"
                  aria-label="Enviar pregunta"
                  disabled={!input.trim() || typing || !kb}
                  className="bg-brand-blue-text hover:bg-accent flex size-11 shrink-0 items-center justify-center rounded-full text-white transition-all disabled:opacity-50"
                >
                  <LuSend aria-hidden="true" className="size-4" />
                </button>
              </form>
            )}
            <p className="text-muted bg-white px-4 pb-2.5 text-[0.7rem] leading-snug sm:pb-3">
              Respuestas automáticas con información pública. Para tu caso, te conectamos con un
              ejecutivo.
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? "Cerrar asistente" : "Abrir asistente virtual"}
        onClick={() => setOpen((o) => !o)}
        className="bg-brand-blue-text shadow-soft hover:bg-accent fixed right-4 bottom-6 z-40 flex size-14 items-center justify-center rounded-full text-white ring-4 ring-white transition-all hover:scale-105 sm:right-6"
      >
        {open ? (
          <LuX aria-hidden="true" className="size-6" />
        ) : (
          <LuMessageCircle aria-hidden="true" className="size-6" />
        )}
        {!open ? (
          <span
            aria-hidden="true"
            className="bg-brand-orange absolute top-0.5 right-0.5 size-3.5 rounded-full ring-2 ring-white"
          />
        ) : null}
      </button>
    </>
  );
}
