import Link from "next/link";

export type View = "tabla" | "grilla";

export default function ViewToggle({
  current,
  hrefFor,
}: {
  current: View;
  hrefFor: (view: View) => string;
}) {
  const options: { view: View; label: string }[] = [
    { view: "tabla", label: "Tabla" },
    { view: "grilla", label: "Grilla" },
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
          className={`flex min-h-10 items-center rounded-md px-3 text-sm font-medium ${
            current === o.view ? "bg-accent text-white" : "text-ink hover:bg-surface-2"
          }`}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
