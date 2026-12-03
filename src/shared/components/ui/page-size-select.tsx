"use client";

import { useRouter } from "next/navigation";
import { PAGE_SIZES } from "@/shared/lib/list-params";
import Listbox from "./listbox";

/** Selector de items por pagina (5, 10 o 50): al elegir uno vuelve a la primera pagina con ese tamano. */
export default function PageSizeSelect({
  value,
  hrefs,
}: {
  value: number;
  /** URL de destino por cada tamano permitido. */
  hrefs: Record<number, string>;
}) {
  const router = useRouter();
  return (
    <Listbox
      label="Por página"
      value={String(value)}
      onChange={(v) => router.push(hrefs[Number(v)] ?? hrefs[10] ?? "?")}
      options={PAGE_SIZES.map((n) => ({
        value: String(n),
        label: String(n),
        short: String(n),
      }))}
      variant="compact"
      direction="up"
      className="w-auto"
    />
  );
}
