"use client";

import { useRouter } from "next/navigation";
import { LuUndo2 } from "react-icons/lu";

/** Vuelve a la página anterior; si se llegó directo a esta URL, lleva a `fallback`. */
export default function BackButton({ fallback, label }: { fallback: string; label: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className="border-line text-ink hover:bg-surface-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border bg-white px-6 text-sm font-semibold transition-colors"
    >
      <LuUndo2 aria-hidden="true" className="size-4" />
      {label}
    </button>
  );
}
