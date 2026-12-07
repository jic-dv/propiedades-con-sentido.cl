"use client";

type Props<T extends string> = {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
};

/** Interruptor de opciones excluyentes (moneda, unidad): pastilla con la opcion activa resaltada. */
export default function Segmented<T extends string>({ label, value, onChange, options }: Props<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="border-line bg-surface grid auto-cols-fr grid-flow-col gap-1 rounded-full border p-1"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`min-h-9 rounded-full px-3 text-sm font-medium transition-colors ${
              active ? "bg-brand-blue-text text-white shadow-sm" : "text-ink hover:bg-white"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
