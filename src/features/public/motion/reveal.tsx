"use client";

import { MotionConfig, motion } from "motion/react";
import type { ReactNode } from "react";

// Aparicion suave al hacer scroll. Un solo lugar define la curva, la duracion y cuando se dispara,
// para que toda la web se mueva igual.
const EASE = [0.22, 1, 0.36, 1] as const;
const VIEWPORT = { once: true, amount: 0.15, margin: "0px 0px -6% 0px" } as const;

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Segundos de espera; sirve para escalonar elementos hermanos. */
  delay?: number;
  /** Desplazamiento inicial en px (positivo: entra desde abajo / desde la derecha). */
  y?: number;
  x?: number;
  /** Escala inicial (1 = sin escala). */
  scale?: number;
};

function props({
  delay = 0,
  y = 26,
  x = 0,
  scale = 1,
}: Omit<RevealProps, "children" | "className">) {
  return {
    initial: { opacity: 0, y, x, scale },
    whileInView: { opacity: 1, y: 0, x: 0, scale: 1 },
    viewport: VIEWPORT,
    transition: { duration: 0.75, ease: EASE, delay },
  };
}

export function Reveal({ children, className, ...rest }: RevealProps) {
  return (
    <motion.div className={className} {...props(rest)}>
      {children}
    </motion.div>
  );
}

/** Igual que Reveal pero para elementos de lista (li), sin romper la semantica. */
export function RevealItem({ children, className, ...rest }: RevealProps) {
  return (
    <motion.li className={className} {...props(rest)}>
      {children}
    </motion.li>
  );
}

/** Respeta "reducir movimiento" del sistema: se quita el desplazamiento y queda solo el fundido. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
