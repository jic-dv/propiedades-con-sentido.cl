"use client";

import Link from "next/link";
import { useActionState, useCallback, useId, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  LuArrowRight,
  LuBriefcase,
  LuBuilding2,
  LuCircleCheck,
  LuLink,
  LuLoader,
  LuMail,
  LuSend,
  LuUser,
} from "react-icons/lu";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import Turnstile from "@/features/auth/components/turnstile";
import { useI18n } from "@/lib/i18n/client";
import { inputClass } from "@/shared/components/ui/input-class";
import Modal from "@/shared/components/ui/modal";
import PhoneField from "@/shared/components/ui/phone-field";
import SelectInput from "@/shared/components/ui/select-input";
import StickyActions from "@/shared/components/ui/sticky-actions";
import type { FormState } from "@/shared/types/form-state";
import { submitAllianceAction } from "./alliance-actions";
import { ALLIANCE_PROPOSALS, ALLIANCE_PROPOSAL_LABEL } from "./alliance-schema";

const initial: FormState = { ok: false };

function Submit() {
  const { t } = useI18n();
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="bg-brand-blue-text hover:bg-accent inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full px-7 text-base font-medium text-white shadow-md transition-colors disabled:opacity-70 sm:w-auto"
    >
      {pending ? (
        <LuLoader aria-hidden="true" className="size-4 animate-spin" />
      ) : (
        <LuSend aria-hidden="true" className="size-4" />
      )}
      {pending ? t("Enviando...") : t("Enviar solicitud")}
    </button>
  );
}

function AllianceForm() {
  const { t } = useI18n();
  const [state, action] = useActionState(submitAllianceAction, initial);
  const uid = useId();
  const v = (k: string) => state.values?.[k] ?? "";
  const err = (k: string) => state.fieldErrors?.[k]?.map((e) => t(e));
  const message = state.message ? t(state.message) : state.message;

  if (state.ok) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-8 text-center">
        <span className="bg-ok-soft text-ok flex size-14 items-center justify-center rounded-full">
          <LuCircleCheck aria-hidden="true" className="size-7" />
        </span>
        <p className="font-display text-ink text-2xl">{t("¡Solicitud enviada!")}</p>
        <p className="text-muted max-w-xs">{message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={message} signal={state} />
      <p className="text-muted -mt-1 text-sm">
        {t(
          "Este espacio es para corredores y corredoras que quieran proponernos una captación compartida, un canje o colaborar en otra región. Tu propuesta le llega a la administración.",
        )}
      </p>
      {/* Campo trampa para bots: oculto a personas y a lectores de pantalla. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {t("No completar")}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset className="flex flex-col gap-5">
        <legend className="text-ink mb-2 text-sm font-semibold">{t("Tus datos")}</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id={`${uid}-first`}
            name="firstName"
            label={t("Nombre")}
            required
            autoComplete="given-name"
            maxLength={80}
            placeholder={t("Tu nombre")}
            icon={<LuUser className="size-4" />}
            defaultValue={v("firstName")}
            errors={err("firstName")}
          />
          <Field
            id={`${uid}-last`}
            name="lastName"
            label={t("Apellido")}
            required
            autoComplete="family-name"
            maxLength={80}
            placeholder={t("Tu apellido")}
            icon={<LuUser className="size-4" />}
            defaultValue={v("lastName")}
            errors={err("lastName")}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id={`${uid}-role`}
            name="role"
            label={t("Rol")}
            required
            maxLength={80}
            placeholder={t("Ej: Corredora de propiedades")}
            icon={<LuBriefcase className="size-4" />}
            defaultValue={v("role")}
            errors={err("role")}
          />
          <Field
            id={`${uid}-brokerage`}
            name="brokerage"
            label={t("Nombre de la corredora")}
            required
            autoComplete="organization"
            maxLength={120}
            placeholder={t("Nombre de tu corredora")}
            icon={<LuBuilding2 className="size-4" />}
            defaultValue={v("brokerage")}
            errors={err("brokerage")}
          />
        </div>
        <div className="grid gap-5">
          <PhoneField
            idPrefix={`${uid}-phone`}
            label={t("Celular")}
            required
            defaultValue={v("phone")}
            errors={err("phone")}
          />
          <Field
            id={`${uid}-email`}
            name="email"
            label={t("Correo")}
            type="email"
            required
            autoComplete="email"
            maxLength={254}
            placeholder={t("tu@correo.cl")}
            icon={<LuMail className="size-4" />}
            defaultValue={v("email")}
            errors={err("email")}
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="text-ink mb-2 text-sm font-semibold">{t("Tu propuesta")}</legend>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-proposal`} className="text-sm font-medium">
            {t("Tipo de colaboración")}
          </label>
          <SelectInput
            id={`${uid}-proposal`}
            name="proposal"
            defaultValue={v("proposal")}
            placeholder={t("Elige una opción")}
            invalid={Boolean(err("proposal"))}
            className="w-full"
            options={ALLIANCE_PROPOSALS.map((p) => ({
              value: p,
              label: t(ALLIANCE_PROPOSAL_LABEL[p]),
            }))}
          />
          {err("proposal") ? <p className="text-danger text-sm">{err("proposal")?.[0]}</p> : null}
        </div>
        <TextArea
          id={`${uid}-interest`}
          name="interest"
          label={t("Descripción de interés")}
          placeholder={t(
            "Ej: Tengo una captación en Valparaíso y busco una corredora en Santiago para compartirla.",
          )}
          defaultValue={v("interest")}
          error={err("interest")?.[0]}
        />
        <TextArea
          id={`${uid}-reason`}
          name="reason"
          label={t("¿Por qué quieres colaborar con nosotros?")}
          placeholder={t("Cuéntanos qué te motiva y qué esperas de la alianza.")}
          defaultValue={v("reason")}
          error={err("reason")?.[0]}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="text-ink mb-1 text-sm font-semibold">{t("Verificación")}</legend>
        <p className="text-muted -mt-1 text-sm">
          {t(
            "Para verificar que eres corredor o corredora, adjunta el enlace de tus redes sociales o de tu sitio web.",
          )}
        </p>
        <Field
          id={`${uid}-link1`}
          name="link1"
          label={t("Red social o sitio web")}
          required
          type="url"
          inputMode="url"
          autoComplete="off"
          maxLength={300}
          placeholder="instagram.com/tu.corredora"
          icon={<LuLink className="size-4" />}
          defaultValue={v("link1")}
          errors={err("link1")}
        />
        <Field
          id={`${uid}-link2`}
          name="link2"
          label={t("Otro enlace (opcional)")}
          type="url"
          inputMode="url"
          autoComplete="off"
          maxLength={300}
          placeholder="linkedin.com/in/tu-perfil"
          icon={<LuLink className="size-4" />}
          defaultValue={v("link2")}
          errors={err("link2")}
        />
      </fieldset>

      <div className="flex flex-col gap-1">
        <label className="text-ink/80 flex items-start gap-3 text-sm">
          <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0" />
          <span>
            {t("Acepto que usen mis datos para evaluar la colaboración, según los")}{" "}
            <Link
              href="/terminos"
              title={t("Términos y condiciones")}
              className="text-brand-blue-text underline underline-offset-2"
            >
              {t("términos")}
            </Link>{" "}
            {t("y la")}{" "}
            <Link
              href="/privacidad"
              title={t("Política de privacidad")}
              className="text-brand-blue-text underline underline-offset-2"
            >
              {t("política de privacidad")}
            </Link>
            .
          </span>
        </label>
        {err("consent") ? <p className="text-danger text-sm">{err("consent")?.[0]}</p> : null}
      </div>
      <Turnstile resetSignal={state} />
      <StickyActions className="flex justify-end">
        <Submit />
      </StickyActions>
    </form>
  );
}

function TextArea({
  id,
  name,
  label,
  placeholder,
  defaultValue,
  error,
}: {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  defaultValue: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        rows={4}
        required
        maxLength={1500}
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass} resize-y py-3`}
      />
      {error ? (
        <p id={`${id}-error`} className="text-danger text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Botón del pie de la web que abre "Captación compartida con nosotros": formulario para que otras corredoras
 * propongan una alianza, un canje o una colaboración en otra región.
 */
export default function AllianceDialog() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="text-ink hover:bg-surface-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold transition-colors"
      >
        {t("Captación compartida con nosotros")}
        <LuArrowRight aria-hidden="true" className="icon-hover size-4" />
      </button>
      <Modal open={open} onClose={close} title={t("Captación compartida con nosotros")} size="lg">
        <AllianceForm />
      </Modal>
    </>
  );
}
