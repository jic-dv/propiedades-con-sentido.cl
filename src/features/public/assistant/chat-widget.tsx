"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { LuArrowRight, LuMessageCircle, LuSend, LuX } from "react-icons/lu";
import { BrandMark } from "../brand-logo";
import { bestMatch, type Faq } from "./match";

type Message = { from: "bot" | "user"; text: string; href?: string };

export default function ChatWidget({
  greeting,
  fallback,
  faqs,
}: {
  greeting: string;
  fallback: string;
  faqs: Faq[];
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ from: "bot", text: greeting }]);
  const reduce = useReducedMotion();
  const panelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  const ask = (text: string) => {
    const question = text.trim().slice(0, 300);
    if (!question || typing) return;
    setMessages((m) => [...m, { from: "user", text: question }]);
    setInput("");
    setTyping(true);
    const match = bestMatch(question, faqs);
    // Pausa breve para que la respuesta se lea como conversacion y no como un salto.
    setTimeout(() => {
      setMessages((m) => [
        ...m,
        match
          ? { from: "bot", text: match.answer, href: match.href || undefined }
          : { from: "bot", text: fallback, href: "/#contacto" },
      ]);
      setTyping(false);
    }, 500);
  };

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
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
            className="shadow-soft border-line fixed right-4 bottom-24 z-40 flex h-[min(34rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-[1.75rem] border bg-white"
          >
            <div className="from-accent bg-gradient-to-br to-[oklch(0.38_0.11_255)] px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-white">
                  <BrandMark className="size-8" />
                </span>
                <div className="flex-1">
                  <p className="font-display text-lg leading-tight">Asistente virtual</p>
                  <p className="text-xs text-white/80">Propiedades con Sentido</p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Cerrar asistente"
                  className="flex size-10 items-center justify-center rounded-full transition-colors hover:bg-white/15"
                >
                  <LuX aria-hidden="true" className="size-5" />
                </button>
              </div>
            </div>

            <div
              ref={logRef}
              role="log"
              aria-live="polite"
              className="bg-surface flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
            >
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex max-w-[85%] flex-col gap-2 rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.from === "bot"
                      ? "text-ink border-line self-start rounded-bl-md border bg-white shadow-sm"
                      : "bg-accent self-end rounded-br-md text-white"
                  }`}
                >
                  <p>{m.text}</p>
                  {m.href ? (
                    <Link
                      href={m.href}
                      onClick={() => setOpen(false)}
                      className="text-brand-blue-text inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
                    >
                      Ver más
                      <LuArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  ) : null}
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
              {messages.length === 1 ? (
                <div className="mt-1 flex flex-wrap gap-2">
                  {faqs.map((f) => (
                    <button
                      key={f.question}
                      type="button"
                      onClick={() => ask(f.question)}
                      className="border-line text-ink hover:border-accent rounded-full border bg-white px-3 py-1.5 text-left text-xs font-medium transition-colors"
                    >
                      {f.question}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
              className="border-line flex items-center gap-2 border-t bg-white p-3"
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
                placeholder="Escribe tu pregunta..."
                className="border-line focus:border-accent min-h-11 flex-1 rounded-full border bg-white px-4 text-sm outline-none"
              />
              <button
                type="submit"
                aria-label="Enviar pregunta"
                disabled={!input.trim() || typing}
                className="bg-accent flex size-11 shrink-0 items-center justify-center rounded-full text-white transition-all hover:brightness-125 disabled:opacity-50"
              >
                <LuSend aria-hidden="true" className="size-4" />
              </button>
            </form>
            <p className="text-muted bg-white px-4 pb-3 text-[0.7rem]">
              Respuestas automáticas y generales. Para tu caso, escríbenos.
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
        className="bg-accent shadow-soft fixed right-4 bottom-6 z-40 flex size-14 items-center justify-center rounded-full text-white ring-4 ring-white transition-all hover:scale-105 hover:brightness-125 sm:right-6"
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
