import Link from "next/link";
import { LuLayoutGrid, LuTable } from "react-icons/lu";

export type View = "tabla" | "grilla";

export default function ViewToggle({
  current,
  hrefFor,
}: {
  current: View;
  hrefFor: (view: View) => string;
}) {
  const options = [
    { view: "tabla" as const, label: "Tabla", Icon: LuTable },
    { view: "grilla" as const, label: "Grilla", Icon: LuLayoutGrid },
  ];
  return (
    <nav
      aria-label="Tipo de vista"
      className="border-line inline-flex rounded-lg border bg-white p-0.5"
    >
      {options.map((o) => (
        <Link
          key={o.view}
          href={hrefFor(o.view)}
          aria-current={current === o.view ? "true" : undefined}
          className={`flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium ${
            current === o.view ? "bg-brand-blue-text text-white" : "text-ink hover:bg-surface-2"
          }`}
        >
          <o.Icon aria-hidden="true" className="size-4" />
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
