"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LuUsers } from "react-icons/lu";
import Listbox from "@/shared/components/ui/listbox";

export const ALL_EXECUTIVES = "todos";

/**
 * Selector del administrador para ver el resumen de toda la plataforma o el de una persona (ejecutivo u otro
 * administrador). Al elegir, la página se recarga con `?ejecutivo=` y todas las cifras se recalculan.
 */
export default function ExecutiveFilter({
  options,
  value,
  tab,
}: {
  options: { value: string; label: string }[];
  value: string;
  tab?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2" aria-busy={pending}>
      <Listbox
        label="Ver resumen de"
        icon={LuUsers}
        align="right"
        value={value}
        onChange={(v) =>
          start(() => {
            const qs = new URLSearchParams();
            if (tab && tab !== "estadisticas") qs.set("tab", tab);
            if (v !== ALL_EXECUTIVES) qs.set("ejecutivo", v);
            const s = qs.toString();
            router.push(s ? `/panel?${s}` : "/panel");
          })
        }
        options={[{ value: ALL_EXECUTIVES, label: "Panorama general" }, ...options]}
      />
    </div>
  );
}
