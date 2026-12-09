"use client";

import { useState } from "react";
import { LuPhone } from "react-icons/lu";
import {
  COUNTRIES,
  DEFAULT_COUNTRY,
  PHONE_HINT,
  countryByCode,
  formatNational,
  splitPhone,
} from "@/shared/lib/phone";
import { useI18n } from "@/lib/i18n/client";
import { inputClass } from "./input-class";
import Listbox from "./listbox";

/**
 * Telefono con codigo de pais (Chile +56 por defecto). Muestra el numero con espacios mientras se escribe y
 * envia un solo campo oculto en formato internacional (+56912345678) que el servidor vuelve a validar.
 */
export default function PhoneField({
  name = "phone",
  idPrefix,
  label = "Teléfono",
  defaultValue,
  errors,
  required,
  hint = PHONE_HINT,
}: {
  name?: string;
  /** Prefijo de los ids cuando hay varios formularios iguales en la pagina. */
  idPrefix?: string;
  label?: string;
  /** E.164 guardado, para precargar. */
  defaultValue?: string;
  errors?: string[];
  required?: boolean;
  hint?: string;
}) {
  const { t } = useI18n();
  const initial = defaultValue ? splitPhone(defaultValue) : null;
  const [code, setCode] = useState(
    () => COUNTRIES.find((c) => c.dial === initial?.dial)?.code ?? DEFAULT_COUNTRY,
  );
  const country = countryByCode(code);
  const [text, setText] = useState(() =>
    initial ? formatNational(initial.dial, initial.national) : "",
  );
  const digits = text.replace(/\D/g, "");
  const id = `${idPrefix ?? name}-national`;
  const error = errors?.[0];

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {t(label)}
      </label>
      <input type="hidden" name={name} value={digits ? `+${country.dial}${digits}` : ""} />
      <div className="flex gap-2">
        <Listbox
          id={`${idPrefix ?? name}-country`}
          variant="field"
          label={t("Código de país")}
          value={code}
          onChange={(c) => {
            setCode(c);
            setText((t) => formatNational(countryByCode(c).dial, t));
          }}
          options={COUNTRIES.map((c) => ({
            value: c.code,
            label: `${c.name} (+${c.dial})`,
            short: `${c.code} +${c.dial}`,
          }))}
          className="w-28 shrink-0 sm:w-36"
        />
        <div className="relative min-w-0 flex-1">
          <span
            aria-hidden="true"
            className="text-brand-blue-text/70 pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
          >
            <LuPhone className="size-4" />
          </span>
          <input
            id={id}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            required={required}
            value={text}
            placeholder={country.dial === "56" ? "9 1234 5678" : t("Número")}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(e) => setText(formatNational(country.dial, e.target.value))}
            className={`${inputClass} pl-10`}
          />
        </div>
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-danger text-sm">
          {t(error)}
        </p>
      ) : (
        <p className="text-muted text-xs">{t(hint)}</p>
      )}
    </div>
  );
}
