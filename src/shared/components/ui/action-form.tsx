"use client";

import { useActionState } from "react";
import FormMessage from "@/features/auth/components/form-message";
import type { FormState } from "@/shared/types/form-state";

const initial: FormState = { ok: false };

/** Formulario para acciones del servidor que devuelven un FormState (muestra su mensaje). */
export default function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, initial);
  return (
    <form action={formAction} className={className ?? "flex flex-col gap-3"}>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      {children}
    </form>
  );
}
