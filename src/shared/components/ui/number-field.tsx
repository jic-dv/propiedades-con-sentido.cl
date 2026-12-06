"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { formatLocalNumber, formatTyping, parseLocalNumber } from "@/shared/lib/number-format";

type Props = {
  id: string;
  value?: number;
  onChange: (value?: number) => void;
  /** Cantidad maxima de decimales (0 = solo enteros). */
  decimals?: number;
  placeholder?: string;
  className?: string;
  /** Sin halo de foco propio: lo dibuja el contenedor. */
  bare?: boolean;
};

const WANTED = /[\d,]/g;

/**
 * Campo numerico con separador de miles (y de decimales cuando corresponde) en tiempo real.
 * Mantiene el cursor en su lugar al reformatear y se sincroniza si el valor cambia desde afuera.
 */
export default function NumberField({
  id,
  value,
  onChange,
  decimals = 0,
  placeholder,
  className,
  bare,
}: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const [text, setText] = useState(() => formatLocalNumber(value, decimals));
  const [seen, setSeen] = useState(value);

  // Si el valor cambia desde afuera (limpiar filtros, cambiar de moneda o de unidad), se vuelve a escribir el texto.
  if (value !== seen) {
    setSeen(value);
    if (parseLocalNumber(text, decimals) !== value) setText(formatLocalNumber(value, decimals));
  }

  useLayoutEffect(() => {
    if (caret.current === null || !ref.current) return;
    ref.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const pos = e.target.selectionStart ?? raw.length;
    const wanted = (raw.slice(0, pos).match(WANTED) ?? []).length;
    const next = formatTyping(raw, decimals);

    // Cursor: justo despues del mismo numero de digitos (y coma) que habia antes de el.
    let seenCount = 0;
    let at = 0;
    while (at < next.length && seenCount < wanted) {
      if (/[\d,]/.test(next[at] ?? "")) seenCount++;
      at++;
    }
    caret.current = at;

    setText(next);
    const n = parseLocalNumber(next, decimals);
    setSeen(n);
    onChange(n);
  }

  return (
    <input
      ref={ref}
      id={id}
      type="text"
      inputMode={decimals > 0 ? "decimal" : "numeric"}
      autoComplete="off"
      value={text}
      onChange={handle}
      placeholder={placeholder}
      data-bare={bare ? "" : undefined}
      className={className}
    />
  );
}
