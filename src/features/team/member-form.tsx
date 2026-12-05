"use client";

import { useActionState } from "react";
import { LuHash, LuMail, LuMapPin } from "react-icons/lu";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import SelectInput from "@/shared/components/ui/select-input";
import StickyActions from "@/shared/components/ui/sticky-actions";
import type { FormState } from "@/shared/types/form-state";
import { addTeamMemberAction, updateTeamMemberAction } from "./actions";
import { TEAM_TITLES, teamTitles } from "./constants";
import TeamPhotoEditor from "./team-photo-editor";

const initial: FormState = { ok: false };

export type MemberDefaults = {
  title: string;
  communes: string;
  code: string;
  email: string;
  form: boolean;
  position: number;
  photoKey: string | null;
  firstName: string;
  lastName: string;
};

/** Alta y edicion de un integrante del equipo. Solo administracion: define lo que se publica en la web. */
export default function MemberForm({
  mode,
  userId,
  candidates,
  defaults,
}: {
  mode: "add" | "edit";
  userId?: string;
  candidates?: { id: string; label: string }[];
  defaults?: MemberDefaults;
}) {
  const [state, action] = useActionState(
    mode === "add" ? addTeamMemberAction : updateTeamMemberAction,
    initial,
  );
  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};
  const d = defaults;
  return (
    // Con una accion de servidor React ya envia multipart (con archivos): no se declara encType.
    <form action={action} className="flex max-w-xl flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      {mode === "add" ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="userId" className="text-sm font-medium">
            Persona
          </label>
          <SelectInput
            id="userId"
            name="userId"
            defaultValue={v.userId ?? ""}
            placeholder="Elige a la persona"
            invalid={Boolean(err.userId?.length)}
            className="max-w-md"
            options={(candidates ?? []).map((c) => ({ value: c.id, label: c.label }))}
          />
          {err.userId?.length ? <p className="text-danger text-sm">{err.userId[0]}</p> : null}
          <p className="text-muted text-xs">Debe tener una cuenta activa.</p>
        </div>
      ) : (
        <input type="hidden" name="userId" value={userId} />
      )}

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Imagen en la web</span>
        <TeamPhotoEditor firstName={d?.firstName} lastName={d?.lastName} currentKey={d?.photoKey} />
        {err.photo?.length ? <p className="text-danger text-sm">{err.photo[0]}</p> : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium">
          Cargo
        </label>
        <SelectInput
          id="title"
          name="title"
          defaultValue={v.title ?? d?.title ?? "ejecutiva"}
          invalid={Boolean(err.title?.length)}
          className="max-w-md"
          options={teamTitles.map((t) => ({ value: t, label: TEAM_TITLES[t].label }))}
        />
        {err.title?.length ? <p className="text-danger text-sm">{err.title[0]}</p> : null}
      </div>

      <Field
        name="communes"
        label="Comunas donde trabaja"
        autoComplete="off"
        maxLength={600}
        defaultValue={v.communes ?? d?.communes}
        errors={err.communes}
        placeholder="Ej: Providencia, Las Condes, Ñuñoa"
        hint="Separadas por coma. Deben ser comunas de Chile."
        icon={<LuMapPin className="size-4" />}
      />
      <Field
        name="code"
        label="Código de identificación"
        autoComplete="off"
        maxLength={20}
        defaultValue={v.code ?? d?.code}
        errors={err.code}
        placeholder="Ej: PCS-0001"
        hint="Uso interno: solo se ve en el CRM, nunca en la web. Si lo dejas vacío se asigna el siguiente."
        icon={<LuHash className="size-4" />}
      />
      <Field
        name="email"
        type="email"
        label="Correo institucional"
        autoComplete="off"
        maxLength={254}
        defaultValue={v.email ?? d?.email}
        errors={err.email}
        placeholder="Ej: nombre@propiedadesconsentido.cl"
        hint="Es el único correo público. No uses un correo personal."
        icon={<LuMail className="size-4" />}
      />
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="form"
          defaultChecked={state.values ? v.form === "on" : (d?.form ?? true)}
          className="mt-0.5 size-5"
        />
        <span>
          Recibir mensajes por el formulario de la plataforma
          <span className="text-muted block text-xs">
            Los mensajes le llegan a su bandeja en Solicitudes de contacto, sin mostrar su teléfono.
          </span>
        </span>
      </label>
      <Field
        name="position"
        type="number"
        label="Orden en la web"
        min={0}
        max={999}
        defaultValue={v.position ?? String(d?.position ?? 0)}
        errors={err.position}
        hint="El número menor aparece primero."
        className="max-w-32"
      />
      <StickyActions>
        <SubmitButton pendingLabel="Guardando...">
          {mode === "add" ? "Agregar al equipo" : "Guardar cambios"}
        </SubmitButton>
      </StickyActions>
    </form>
  );
}
