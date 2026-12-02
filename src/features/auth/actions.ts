"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNextPath } from "@/lib/auth/safe-redirect";
import {
  requestResetSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
  verifyLinkSchema,
} from "@/lib/auth/schemas";
import { LEGAL_VERSION } from "@/features/legal/version";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";

export type { FormState };

function readForm(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

function invalid(error: z.ZodError, raw: Record<string, string>): FormState {
  const SENSITIVE = new Set(["password", "confirmPassword", "captchaToken"]);
  const safe = Object.fromEntries(Object.entries(raw).filter(([key]) => !SENSITIVE.has(key)));
  return {
    ok: false,
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]>,
    values: safe,
  };
}

const CAPTCHA_ERROR = "No pudimos verificar que eres una persona. Inténtalo de nuevo.";
const RATE_LIMIT_ERROR = "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.";
const GENERIC_ERROR = "Ocurrió un error inesperado. Inténtalo de nuevo.";

function captchaToken(raw: Record<string, string>) {
  return raw.captchaToken || undefined;
}

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readForm(formData);
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        first_name: parsed.data.firstName,
        last_name: parsed.data.lastName,
        // La fecha de aceptacion la fija la base de datos al crear el perfil.
        terms_version: LEGAL_VERSION,
      },
      captchaToken: captchaToken(raw),
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { ok: false, fieldErrors: { password: ["Elige una contraseña más segura"] } };
    }
    if (error.code === "captcha_failed") return { ok: false, message: CAPTCHA_ERROR };
    if (error.status === 429 || error.code === "over_request_rate_limit") {
      return { ok: false, message: RATE_LIMIT_ERROR };
    }
    return { ok: false, message: GENERIC_ERROR };
  }

  // Respuesta identica exista o no la cuenta (anti enumeracion).
  return {
    ok: true,
    message:
      "Revisa tu correo: si la dirección puede registrarse, te enviamos un enlace para confirmar tu cuenta. Después de confirmar, un administrador debe aprobar tu acceso.",
  };
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readForm(formData);
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { captchaToken: captchaToken(raw) },
  });

  if (error || !data.user) {
    const values = { email: parsed.data.email };
    if (error?.code === "captcha_failed") return { ok: false, message: CAPTCHA_ERROR, values };
    if (error?.status === 429 || error?.code === "over_request_rate_limit") {
      return { ok: false, message: RATE_LIMIT_ERROR, values };
    }
    if (error?.code === "email_not_confirmed") {
      return {
        ok: false,
        message: "Confirma tu correo antes de ingresar. Revisa tu bandeja.",
        values,
      };
    }
    return { ok: false, message: "Correo o contraseña incorrectos.", values };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", data.user.id)
    .single();

  if (!profile || profile.status === "disabled") {
    await supabase.auth.signOut();
    return {
      ok: false,
      message: "Tu cuenta está deshabilitada. Contacta al administrador.",
      values: { email: parsed.data.email },
    };
  }
  if (profile.status === "pending") redirect("/pendiente-aprobacion");

  redirect(safeNextPath(raw.siguiente));
}

export async function requestPasswordResetAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const raw = readForm(formData);
  const parsed = requestResetSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    captchaToken: captchaToken(raw),
  });

  if (error?.code === "captcha_failed") return { ok: false, message: CAPTCHA_ERROR };
  if (error?.status === 429 || error?.code === "over_request_rate_limit") {
    return { ok: false, message: RATE_LIMIT_ERROR };
  }

  // Misma respuesta exista o no la cuenta, y tambien ante errores internos.
  return {
    ok: true,
    message:
      "Si el correo está registrado, te enviamos las instrucciones para restablecer tu contraseña.",
  };
}

export async function verifyLinkAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readForm(formData);
  const parsed = verifyLinkSchema.safeParse({ tokenHash: raw.tokenHash, type: raw.type });
  if (!parsed.success) {
    return { ok: false, message: "El enlace no es válido o ya fue utilizado." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: parsed.data.tokenHash,
    type: parsed.data.type,
  });
  if (error) return { ok: false, message: "El enlace no es válido o ya fue utilizado." };

  redirect(parsed.data.type === "recovery" ? "/restablecer-contrasena" : "/pendiente-aprobacion");
}

export async function updatePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const raw = readForm(formData);
  const parsed = updatePasswordSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return { ok: false, message: "Tu sesión expiró. Solicita un nuevo enlace de recuperación." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password") {
      return { ok: false, fieldErrors: { password: ["Elige una contraseña más segura"] } };
    }
    if (error.code === "same_password") {
      return { ok: false, fieldErrors: { password: ["La nueva contraseña debe ser distinta"] } };
    }
    return { ok: false, message: GENERIC_ERROR };
  }

  // Invalida todas las sesiones activas tras cambiar la contrasena.
  await supabase.auth.signOut({ scope: "global" });
  redirect("/ingresar?mensaje=contrasena-actualizada");
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/ingresar");
}
