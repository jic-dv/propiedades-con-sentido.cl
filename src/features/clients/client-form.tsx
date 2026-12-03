"use client";

import StickyActions from "@/shared/components/ui/sticky-actions";
import { inputClass } from "@/shared/components/ui/input-class";
import PhoneField from "@/shared/components/ui/phone-field";
import SelectInput from "@/shared/components/ui/select-input";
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
        className={`${inputClass} py-2.5`}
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

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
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
        <div className="sm:col-span-2">
          <Field
            name="email"
            label="Correo"
            type="email"
            maxLength={254}
            defaultValue={v("email")}
            errors={err("email")}
          />
        </div>
        <div className="sm:col-span-2">
          <PhoneField
            defaultValue={v("phone")}
            errors={err("phone")}
            hint="Correo o teléfono: al menos uno. Ejemplo: +56 9 1234 5678"
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="status" className="text-sm font-medium">
            Estado
          </label>
          <SelectInput
            id="status"
            name="status"
            defaultValue={v("status") || "nuevo"}
            options={[
              ...clientStatuses.map((s) => ({ value: s, label: `${CLIENT_STATUS_LABEL[s]}` })),
            ]}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="property_id" className="text-sm font-medium">
            Propiedad de interés
          </label>
          <SelectInput
            id="property_id"
            name="property_id"
            defaultValue={v("property_id")}
            options={[
              { value: "", label: "Ninguna" },
              ...properties.map((p) => ({ value: p.id, label: `${p.title}` })),
            ]}
          />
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
      <StickyActions>
        <SubmitButton pendingLabel="Guardando...">{submitLabel}</SubmitButton>
      </StickyActions>
    </form>
  );
}
