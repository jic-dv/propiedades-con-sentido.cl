import type { ComponentProps } from "react";

type FieldProps = Omit<ComponentProps<"input">, "id" | "name"> & {
  name: string;
  label: string;
  hint?: string;
  errors?: string[];
};

export default function Field({ name, label, hint, errors, className, ...input }: FieldProps) {
  const hintId = `${name}-hint`;
  const errorId = `${name}-error`;
  const describedBy = [hint ? hintId : null, errors?.length ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={errors?.length ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`border-muted text-ink aria-[invalid=true]:border-danger min-h-11 rounded-lg border bg-white px-3 text-base ${className ?? ""}`}
        {...input}
      />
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
