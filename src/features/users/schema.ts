import { z } from "zod";

const NAME_PATTERN = /^[\p{L}][\p{L}\p{M}' .-]*$/u;

const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Ingresa ${label}`)
    .max(80, `${label} es demasiado largo`)
    .regex(NAME_PATTERN, `${label} contiene caracteres no válidos`);

/** Datos para crear un usuario desde el panel: queda activo y recibe una invitación para elegir su contraseña. */
export const createUserSchema = z.object({
  firstName: personName("el nombre"),
  lastName: personName("el apellido"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "El correo es demasiado largo")
    .pipe(z.email("Ingresa un correo válido")),
  roleId: z.uuid("Elige un rol"),
});
