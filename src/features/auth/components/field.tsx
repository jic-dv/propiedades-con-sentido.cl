import type { ComponentProps, ReactNode } from "react";
import { inputClass } from "@/shared/components/ui/input-class";

type FieldProps = Omit<ComponentProps<"input">, "name"> & {
  name: string;
  label: string;
  hint?: string;
  errors?: string[];
  /** Icono decorativo dentro del campo, a la izquierda. */
  icon?: ReactNode;
  /** Control a la derecha dentro del campo (por ejemplo, mostrar la contrasena). */
  trailing?: ReactNode;
};

export default function Field({
  id,
  name,
  label,
  hint,
  errors,
  icon,
  trailing,
  className,
  ...input
}: FieldProps) {
  // `id` permite varias instancias del mismo formulario en una pagina sin ids repetidos.
  const fieldId = id ?? name;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = [hint ? hintId : null, errors?.length ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        {icon ? (
          <span
            aria-hidden="true"
            className="text-brand-blue-text/70 pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
          >
            {icon}
          </span>
        ) : null}
        <input
          id={fieldId}
          name={name}
          aria-invalid={errors?.length ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`${inputClass} ${icon ? "pl-10" : ""} ${trailing ? "pr-12" : ""} ${className ?? ""}`}
          {...input}
        />
        {trailing ? (
          <span className="absolute top-1/2 right-1 -translate-y-1/2">{trailing}</span>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className="text-muted text-sm">
          {hint}
        </p>
      ) : null}
      {errors?.length ? (
        <p id={errorId} className="text-danger text-sm">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}
