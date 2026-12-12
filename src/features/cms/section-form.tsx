"use client";

import StickyActions from "@/shared/components/ui/sticky-actions";
import { inputClass } from "@/shared/components/ui/input-class";
import { useActionState } from "react";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import type { FormState } from "@/shared/types/form-state";
import { saveSectionAction } from "./actions";
import type { SectionDef } from "./registry";
import VideoSlots from "./video-slots";

const initial: FormState = { ok: false };

export default function SectionForm({
  pageKey,
  section,
  locale,
  values,
  published,
}: {
  pageKey: string;
  section: SectionDef;
  locale: string;
  values: Record<string, string>;
  published: boolean;
}) {
  const [state, action] = useActionState(saveSectionAction, initial);
  const v = (k: string) => state.values?.[k] ?? values[k] ?? "";

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      <input type="hidden" name="page" value={pageKey} />
      <input type="hidden" name="section" value={section.key} />
      <input type="hidden" name="locale" value={locale} />
      {section.fields
        .filter((f) => !f.group)
        .map((f) =>
          f.type === "textarea" ? (
            <div key={f.key} className="flex flex-col gap-1.5">
              <label htmlFor={f.key} className="text-sm font-medium">
                {f.label}
              </label>
              <textarea
                id={f.key}
                name={f.key}
                rows={f.max > 500 ? 8 : 4}
                maxLength={f.max}
                defaultValue={v(f.key)}
                aria-invalid={state.fieldErrors?.[f.key] ? true : undefined}
                className={`${inputClass} py-2.5`}
              />
              {f.hint ? <p className="text-muted text-sm">{f.hint}</p> : null}
              {state.fieldErrors?.[f.key] ? (
                <p className="text-danger text-sm">{state.fieldErrors[f.key]?.[0]}</p>
              ) : null}
            </div>
          ) : (
            <Field
              key={f.key}
              name={f.key}
              label={f.label}
              hint={f.hint}
              maxLength={f.max}
              defaultValue={v(f.key)}
              errors={state.fieldErrors?.[f.key]}
            />
          ),
        )}
      {section.fields.some((f) => f.group) ? (
        <VideoSlots
          fields={section.fields.filter((f) => f.group)}
          value={v}
          errors={state.fieldErrors}
        />
      ) : null}
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" name="is_published" defaultChecked={published} className="size-5" />
        Mostrar esta sección en la web
      </label>
      <p className="text-muted text-sm">
        Si dejas un campo vacío, la web usa el texto por defecto.
      </p>
      <StickyActions>
        <SubmitButton pendingLabel="Guardando...">Guardar contenido</SubmitButton>
      </StickyActions>
    </form>
  );
}
