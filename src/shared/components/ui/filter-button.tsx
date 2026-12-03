import { LuListFilter } from "react-icons/lu";
import { buttonClasses } from "./button";

/** Boton de filtros: destacado y con icono para que se note que hay que pulsarlo para aplicar los cambios. */
export default function FilterButton() {
  return (
    <button
      type="submit"
      className={`${buttonClasses("primary")} w-full gap-2 shadow-md sm:w-auto`}
    >
      <LuListFilter aria-hidden="true" className="size-4" />
      Filtrar
    </button>
  );
}
