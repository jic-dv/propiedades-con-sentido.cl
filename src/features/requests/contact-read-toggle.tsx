"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LuMailCheck, LuMailOpen } from "react-icons/lu";
import { setContactRequestReadAction } from "@/features/clients/actions";
import { useToast } from "@/shared/components/ui/toaster";

/** Marca una solicitud del formulario como leida o sin leer; el pin rojo del menu se actualiza con ella. */
export default function ContactReadToggle({
  id,
  read,
  kind,
}: {
  id: string;
  read: boolean;
  kind?: "whatsapp" | "chatbot" | "alianza";
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  const Icon = read ? LuMailOpen : LuMailCheck;
  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      onClick={() =>
        start(async () => {
          const res = await setContactRequestReadAction({ id, read: !read, kind });
          notify({ tone: res.ok ? "success" : "error", message: res.message });
          router.refresh();
        })
      }
      className="border-line text-ink hover:bg-surface-2 inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors disabled:opacity-70"
    >
      <Icon aria-hidden="true" className="size-4" />
      {read ? "Marcar como no leído" : "Marcar como leído"}
    </button>
  );
}
