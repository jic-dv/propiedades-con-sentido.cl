import { z } from "zod";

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

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Ingresa tu contraseña").max(72),
});

export const updatePasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });

/** Contrasena nueva definida por un administrador para otra cuenta. */
export const adminSetPasswordSchema = z.object({ userId: z.uuid(), password: newPassword });

export const verifyLinkSchema = z.object({
  tokenHash: z
    .string()
    .min(10)
    .max(200)
    .regex(/^[A-Za-z0-9_-]+$/),
  type: z.enum(["email", "recovery", "invite"]),
});
