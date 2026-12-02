import { z } from "zod";
import { parsePhone } from "./phone";

/** Telefono obligatorio: llega como "+56912345678" (o con espacios) y sale normalizado en E.164. */
export const phoneSchema = z
  .string()
  .trim()
  .max(24, "Teléfono demasiado largo")
  .transform((v, ctx) => {
    const r = parsePhone(v);
    if (!r.ok) {
      ctx.addIssue({ code: "custom", message: r.error });
      return z.NEVER;
    }
    return r.e164;
  });

/** Telefono opcional: vacio es null; si hay algo, debe ser valido. */
export const optionalPhoneSchema = z
  .string()
  .trim()
  .max(24, "Teléfono demasiado largo")
  .transform((v, ctx) => {
    if (v === "") return null;
    const r = parsePhone(v);
    if (!r.ok) {
      ctx.addIssue({ code: "custom", message: r.error });
      return z.NEVER;
    }
    return r.e164;
  });
