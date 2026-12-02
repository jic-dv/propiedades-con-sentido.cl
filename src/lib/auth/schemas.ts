import { z } from "zod";

const NAME_PATTERN = /^[\p{L}][\p{L}\p{M}' .-]*$/u;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "El correo es demasiado largo")
  .pipe(z.email("Ingresa un correo válido"));

// Largo minimo por sobre reglas de composicion. 72 es el limite de bytes de bcrypt.
const newPassword = z
  .string()
  .min(12, "La contraseña debe tener al menos 12 caracteres")
  .max(72, "La contraseña no puede superar los 72 caracteres");

const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Ingresa ${label}`)
    .max(80, `${label} es demasiado largo`)
    .regex(NAME_PATTERN, `${label} contiene caracteres no válidos`);

export const signUpSchema = z
  .object({
    firstName: personName("tu nombre"),
    lastName: personName("tu apellido"),
    email,
    password: newPassword,
    confirmPassword: z.string(),
    acceptTerms: z.literal("on", "Debes aceptar los términos y la política de privacidad"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Ingresa tu contraseña").max(72),
});

export const requestResetSchema = z.object({ email });

export const updatePasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });

export const verifyLinkSchema = z.object({
  tokenHash: z
    .string()
    .min(10)
    .max(200)
    .regex(/^[A-Za-z0-9_-]+$/),
  type: z.enum(["email", "recovery"]),
});
