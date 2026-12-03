import { z } from "zod";
import { phoneSchema } from "@/shared/lib/phone-schema";

const NAME_PATTERN = /^[\p{L}][\p{L}\p{M}' .-]*$/u;

const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Ingresa ${label}`)
    .max(80, `${label} es demasiado largo`)
    .regex(NAME_PATTERN, `${label} contiene caracteres no válidos`);

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 72;

/**
 * Datos para crear un usuario desde el panel. Queda activo y con el correo ya confirmado: quien lo crea define
 * una contrasena manual o pide que se genere una. El telefono es obligatorio porque es el contacto publico
 * del ejecutivo para los clientes.
 */
export const createUserSchema = z
  .object({
    firstName: personName("el nombre"),
    lastName: personName("el apellido"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "El correo es demasiado largo")
      .pipe(z.email("Ingresa un correo válido")),
    phone: phoneSchema,
    roleId: z.uuid("Elige un rol"),
    passwordMode: z.enum(["generate", "manual"]),
    password: z.string().max(PASSWORD_MAX, `Máximo ${PASSWORD_MAX} caracteres`).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.passwordMode === "manual" && (v.password ?? "").length < PASSWORD_MIN) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres`,
      });
    }
  });
