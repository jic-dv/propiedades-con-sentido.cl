"use client";

import { useState } from "react";
import Listbox, { type ListboxOption } from "./listbox";

/**
 * Selector para formularios (incluidos los de filtros con GET): se comporta como un select nativo, con
 * `name` y valor inicial, pero con la lista animada de la web. El valor viaja en un campo oculto.
 */
export default function SelectInput({
  id,
  name,
  defaultValue = "",
  options,
  className = "min-w-48",
  invalid,
  placeholder,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  options: ListboxOption[];
  className?: string;
  invalid?: boolean;
  placeholder?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  return (
    <Listbox
      id={id}
      name={name}
      variant="field"
      label={name}
      value={value}
      onChange={setValue}
      options={options}
      className={className}
      invalid={invalid}
      placeholder={placeholder}
    />
  );
}
