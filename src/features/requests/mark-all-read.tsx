"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LuCheckCheck } from "react-icons/lu";
import { markAllMessagesReadAction } from "@/features/clients/actions";
import { useToast } from "@/shared/components/ui/toaster";

/** Marca como leidos todos los mensajes nuevos; con ello desaparece el pin rojo hasta que llegue otro. */
export default function MarkAllRead({ unread }: { unread: number }) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  if (unread === 0) return null;
  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      onClick={() =>
        start(async () => {
          const res = await markAllMessagesReadAction();
          notify({
            tone: res.ok ? "success" : "error",
            message: res.message,
            key: "msgs-all-read",
          });
          router.refresh();
        })
      }
      className="bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-md transition-[filter] hover:brightness-110 disabled:opacity-70"
    >
      <LuCheckCheck aria-hidden="true" className="size-4" />
      Marcar todos como leídos ({unread})
    </button>
  );
}
