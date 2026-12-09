"use client";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { FaWhatsapp } from "react-icons/fa6";
import { LuLoader, LuUser } from "react-icons/lu";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import Turnstile from "@/features/auth/components/turnstile";
import { useI18n } from "@/lib/i18n/client";
import Modal from "@/shared/components/ui/modal";
import PhoneField from "@/shared/components/ui/phone-field";
import StickyActions from "@/shared/components/ui/sticky-actions";
import type { FormState } from "@/shared/types/form-state";
import { submitWhatsappLeadAction } from "./whatsapp-actions";

const initial: FormState = { ok: false };

function Submit() {
  const { t } = useI18n();
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[oklch(0.52_0.14_150)] px-6 text-base font-semibold text-white shadow-md transition-[filter] hover:brightness-110 disabled:opacity-70"
    >
      {pending ? (
        <LuLoader aria-hidden="true" className="size-5 animate-spin" />
      ) : (
        <FaWhatsapp aria-hidden="true" className="size-5" />
      )}
      {pending ? t("Registrando...") : t("Contactar al ejecutivo")}
    </button>
  );
}

/**
 * Antes de abrir el WhatsApp del ejecutivo se piden nombre, apellido y teléfono. Esos datos se registran para la
 * administración (pestaña Whatsapp del CRM) y recién entonces se redirige al chat.
 */
export default function WhatsappDialog({
  propertyId,
  broker,
}: {
  propertyId: string;
  broker: string | null;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [state, action] = useActionState(submitWhatsappLeadAction, initial);
  const uid = useId();
  const v = (k: string) => state.values?.[k] ?? "";
  const err = (k: string) => state.fieldErrors?.[k]?.map((e) => t(e));
  const message = state.message ? t(state.message) : state.message;
  const opened = useRef<string | null>(null);
  const [blocked, setBlocked] = useState(false);

  // Registrado: se abre WhatsApp. Si el navegador bloquea la ventana, queda el enlace para tocar.
  useEffect(() => {
    if (!state.ok || !state.url || opened.current === state.url) return;
    opened.current = state.url;
    const win = window.open(state.url, "_blank", "noopener,noreferrer");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!win) setBlocked(true);
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[oklch(0.52_0.14_150)] px-5 text-base font-semibold text-white shadow-md transition-[filter] hover:brightness-110"
      >
        <FaWhatsapp aria-hidden="true" className="icon-hover size-5" />
        {t("Consultar por WhatsApp")}
      </button>
      <Modal open={open} onClose={close} title={t("Consulta por WhatsApp")} size="md">
        {state.ok && state.url ? (
          <div role="status" className="flex flex-col items-center gap-4 py-6 text-center">
            <span className="bg-pcs-green flex size-14 items-center justify-center rounded-full text-white">
              <FaWhatsapp aria-hidden="true" className="size-7" />
            </span>
            <p className="font-display text-ink text-2xl">{t("¡Listo!")}</p>
            <p className="text-muted max-w-xs">
              {blocked
                ? t(
                    "Tu navegador bloqueó la ventana. Toca el botón para ir al WhatsApp del ejecutivo.",
                  )
                : t("Abrimos el WhatsApp del ejecutivo en otra pestaña.")}
            </p>
            <a
              href={state.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[oklch(0.52_0.14_150)] px-6 text-base font-semibold text-white shadow-md"
            >
              <FaWhatsapp aria-hidden="true" className="size-5" />
              {t("Ir a WhatsApp")}
            </a>
          </div>
        ) : (
          <form action={action} className="flex flex-col gap-5" noValidate>
            <FormMessage ok={state.ok} message={message} signal={state} />
            <p className="text-muted -mt-1 text-sm">
              {broker
                ? t(
                    "Para escribirle a {broker}, déjanos tus datos. Así la corredora puede registrar tu consulta y atenderte mejor.",
                    { broker },
                  )
                : t(
                    "Para escribirle al ejecutivo, déjanos tus datos. Así la corredora puede registrar tu consulta y atenderte mejor.",
                  )}
            </p>
            <input type="hidden" name="propertyId" value={propertyId} />
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                {t("No completar")}
                <input type="text" name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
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
            <PhoneField
              idPrefix={`${uid}-phone`}
              label={t("Teléfono")}
              required
              defaultValue={v("phone")}
              errors={err("phone")}
            />
            <div className="flex flex-col gap-1">
              <label className="text-ink/80 flex items-start gap-3 text-sm">
                <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0" />
                <span>
                  {t("Acepto que registren mis datos para atender mi consulta, según los")}{" "}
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
            <StickyActions>
              <Submit />
            </StickyActions>
          </form>
        )}
      </Modal>
    </>
  );
}
