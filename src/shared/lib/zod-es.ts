import { z } from "zod";

const fmt = (n: unknown) => new Intl.NumberFormat("es-CL").format(Number(n));

/**
 * Mensajes por defecto de zod en espanol claro. Solo se usan cuando el esquema no define uno propio,
 * asi un campo numerico vacio o fuera de rango nunca muestra texto en ingles.
 */
z.config({
  customError: (issue) => {
    switch (issue.code) {
      case "invalid_type":
        if (issue.expected === "number" || issue.expected === "int")
          return "Ingresa un número válido";
        if (issue.expected === "string") return "Completa este campo";
        if (issue.expected === "boolean") return "Elige una opción";
        return "Dato no válido";
      case "too_small": {
        const min = fmt(issue.minimum);
        if (issue.origin === "number" || issue.origin === "int")
          return issue.inclusive === false
            ? `Debe ser mayor que ${min}`
            : `El valor mínimo es ${min}`;
        if (issue.origin === "array") return `Elige al menos ${min}`;
        return `Escribe al menos ${min} caracteres`;
      }
      case "too_big": {
        const max = fmt(issue.maximum);
        if (issue.origin === "number" || issue.origin === "int")
          return issue.inclusive === false
            ? `Debe ser menor que ${max}`
            : `El valor máximo es ${max}`;
        if (issue.origin === "array") return `Elige como máximo ${max}`;
        return `Máximo ${max} caracteres`;
      }
      case "invalid_value":
        return "Elige una opción de la lista";
      case "invalid_format":
        return "El formato no es válido";
      case "not_multiple_of":
        return "El valor no es válido";
      default:
        return undefined;
    }
  },
});
