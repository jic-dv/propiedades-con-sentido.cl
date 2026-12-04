"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import type { FormState } from "@/shared/types/form-state";
import { removeTeamMemberAction } from "./actions";

const initial: FormState = { ok: false };

/** Retira a la persona de la web y vuelve a la lista cuando el servidor ya invalido el cache publico. */
export default function RemoveMember({ userId }: { userId: string }) {
  const router = useRouter();
  const [state, action] = useActionState(removeTeamMemberAction, initial);
  useEffect(() => {
    if (state.ok) router.push("/panel/equipo?mensaje=equipo-retirado");
  }, [state, router]);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormMessage ok={state.ok} message={state.ok ? undefined : state.message} signal={state} />
      <input type="hidden" name="userId" value={userId} />
      <div>
        <SubmitButton variant="danger" pendingLabel="Retirando...">
          Retirar del equipo
        </SubmitButton>
      </div>
    </form>
  );
}
