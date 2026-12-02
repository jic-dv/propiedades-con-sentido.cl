"use client";

import { useActionState } from "react";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import type { FormState } from "@/shared/types/form-state";
import { CLIENT_STATUS_LABEL, clientStatuses } from "./constants";

export type PropertyOption = { id: string; title: string };
const initial: FormState = { ok: false };

function TextArea({
  name,
  label,
  value,
  max,
  errors,
}: {
  name: string;
  label: string;
  value: string;
  max: number;
  errors?: string[];
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        rows={4}
        maxLength={max}
        defaultValue={value}
        aria-invalid={errors?.length ? true : undefined}
        className="border-muted rounded-lg border bg-white p-3 text-base"
      />
      {errors?.length ? <p className="text-danger text-sm">{errors[0]}</p> : null}
    </div>
  );
}

export default function ClientForm({
  action,
  values,
  properties,
  clientId,
  submitLabel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  values: Record<string, string>;
  properties: PropertyOption[];
  clientId?: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initial);
  const v = (k: string) => state.values?.[k] ?? values[k] ?? "";
  const err = (k: string) => state.fieldErrors?.[k];
  const selectClass = "border-muted min-h-11 rounded-lg border bg-white px-3 text-base";

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} />
      {clientId ? <input type="hidden" name="id" value={clientId} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="first_name"
          label="Nombre"
          required
          maxLength={80}
          defaultValue={v("first_name")}
          errors={err("first_name")}
        />
        <Field
          name="last_name"
          label="Apellido"
          maxLength={80}
          defaultValue={v("last_name")}
          errors={err("last_name")}
        />
        <Field
          name="email"
          label="Correo"
          type="email"
          maxLength={254}
          defaultValue={v("email")}
          errors={err("email")}
        />
        <Field
          name="phone"
          label="Teléfono"
          type="tel"
          maxLength={20}
          defaultValue={v("phone")}
          errors={err("phone")}
          hint="Correo o teléfono: al menos uno."
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="status" className="text-sm font-medium">
            Estado
          </label>
          <select
            id="status"
            name="status"
            defaultValue={v("status") || "nuevo"}
            className={selectClass}
          >
            {clientStatuses.map((s) => (
              <option key={s} value={s}>
                {CLIENT_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="property_id" className="text-sm font-medium">
            Propiedad de interés
          </label>
          <select
            id="property_id"
            name="property_id"
            defaultValue={v("property_id")}
            className={selectClass}
          >
            <option value="">Ninguna</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <TextArea
        name="message"
        label="Mensaje del cliente"
        value={v("message")}
        max={2000}
        errors={err("message")}
      />
      <TextArea
        name="notes"
        label="Notas internas"
        value={v("notes")}
        max={5000}
        errors={err("notes")}
      />
      <div>
        <SubmitButton pendingLabel="Guardando...">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
