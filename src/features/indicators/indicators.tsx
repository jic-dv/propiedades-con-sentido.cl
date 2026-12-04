import { LuBadgeDollarSign, LuLandmark } from "react-icons/lu";
import { getIndicators } from "./queries";

const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 2,
});
const day = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", timeZone: "UTC" });

/** Valores de hoy de la UF y del dolar, junto al perfil en la barra superior. Si no hay datos, no muestra nada. */
export default async function Indicators() {
  const data = await getIndicators();
  if (!data) return null;
  const items = [
    { key: "uf", label: "UF", value: data.uf, icon: LuLandmark },
    { key: "usd", label: "Dólar", value: data.dollar, icon: LuBadgeDollarSign },
  ];
  return (
    <ul aria-label="Indicadores económicos" className="mr-auto flex items-center gap-2">
      {items.map(({ key, label, value, icon: Icon }) => (
        <li
          key={key}
          title={`Valor al ${day.format(new Date(value.date))}. Fuente: Banco Central de Chile.`}
          className="bg-accent-soft text-ink flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2.5 text-sm"
        >
          <Icon aria-hidden="true" className="text-brand-blue-text size-4" />
          <span className="text-muted text-xs font-medium">{label}</span>
          <span className="font-semibold tabular-nums">{clp.format(value.value)}</span>
        </li>
      ))}
    </ul>
  );
}
