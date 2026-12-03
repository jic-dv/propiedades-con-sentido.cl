"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { optionalPhoneSchema } from "@/shared/lib/phone-schema";
import type { FormState } from "@/shared/types/form-state";

const NAME_PATTERN = /^[\p{L}][\p{L}\p{M}' .-]*$/u;
const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Ingresa ${label}`)
    .max(80, `${label} es demasiado largo`)
    .regex(NAME_PATTERN, `${label} contiene caracteres no válidos`);

const profileSchema = z.object({
  firstName: personName("tu nombre"),
  lastName: personName("tu apellido"),
  phone: optionalPhoneSchema,
});

/** Cada persona actualiza solo sus datos de contacto; rol, estado y correo siguen siendo de administracion. */
export async function updateProfileAction(_p: FormState, formData: FormData): Promise<FormState> {
  const user = await requireActiveUser();
  const parsed = profileSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    phone: formData.get("phone") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revisa los datos.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  const supabase = await createClient();
  const { error, data } = await supabase
    .from("profiles")
    .update({
      first_name: parsed.data.firstName,
      last_name: parsed.data.lastName,
      phone: parsed.data.phone,
    })
    .eq("id", user.id)
    .select("id");
  if (error || !data?.length) {
    return { ok: false, message: "No se pudo guardar tu perfil. Inténtalo de nuevo." };
  }
  revalidatePath("/panel", "layout");
  return { ok: true, message: "Perfil actualizado." };
}
