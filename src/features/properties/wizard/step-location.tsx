"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useMemo } from "react";
import { LuLocateFixed, LuLock, LuMapPin } from "react-icons/lu";
import type { GeocodeCandidate } from "../geocode-action";
import { Grid, Group, SelectField, TextField } from "./ui";
import { errorOf, type Catalogs, type StepProps } from "./types";

// Leaflet usa `window`: el mapa se carga solo en el navegador.
const MapPicker = dynamic(() => import("./map-picker"), {
  ssr: false,
  loading: () => <Skeleton className="h-72 rounded-2xl sm:h-96" />,
});

export default function StepLocation({
  value: v,
  errors,
  patch,
  regions,
  communes,
}: StepProps<"location"> & Pick<Catalogs, "regions" | "communes">) {
  const err = (k: string) => errorOf(errors, `location.${k}`);
  const regionName = regions.find((r) => r.id === v.regionId)?.name;
  const communeName = communes.find((c) => c.id === v.communeId)?.name;
  const visibleCommunes = communes.filter((c) => c.regionId === v.regionId);

  // Lugares que consulta el mapa, del mas especifico al mas amplio: asi el punto aparece apenas se elige la region.
  const candidates = useMemo<GeocodeCandidate[]>(() => {
    const street = [v.street, [v.number, v.letter].filter(Boolean).join("")]
      .filter(Boolean)
      .join(" ");
    const area = [communeName, regionName, "Chile"].filter(Boolean).join(", ");
    const list: GeocodeCandidate[] = [];
    if (communeName && street) list.push({ q: `${street}, ${area}`, zoom: 17 });
    if (communeName && v.reference) list.push({ q: `${v.reference}, ${area}`, zoom: 16 });
    if (communeName) list.push({ q: area, zoom: 13 });
    if (regionName) list.push({ q: `${regionName}, Chile`, zoom: 8 });
    return list;
  }, [v.street, v.number, v.letter, v.reference, communeName, regionName]);

  return (
    <div className="flex flex-col gap-6">
      <Group
        title="Dirección"
        icon={LuMapPin}
        tone="blue"
        description="Elige país, región y comuna; el mapa pone el punto apenas eliges y se ajusta con lo que escribes."
      >
        <Grid cols={3}>
          <SelectField
            id="country"
            label="País"
            required
            value="Chile"
            options={[{ value: "Chile", label: "Chile" }]}
            onChange={() => undefined}
          />
          <SelectField
            id="region"
            label="Región"
            required
            placeholder="Selecciona la región"
            value={v.regionId === null ? null : String(v.regionId)}
            options={regions.map((r) => ({ value: String(r.id), label: r.name }))}
            onChange={(id) => patch({ regionId: id === null ? null : Number(id), communeId: null })}
            error={err("regionId")}
          />
          <SelectField
            id="commune"
            label="Comuna"
            required
            placeholder={v.regionId === null ? "Primero elige la región" : "Selecciona la comuna"}
            value={v.communeId === null ? null : String(v.communeId)}
            options={visibleCommunes.map((c) => ({ value: String(c.id), label: c.name }))}
            onChange={(id) => patch({ communeId: id === null ? null : Number(id) })}
            error={err("communeId")}
          />
        </Grid>
        <Grid cols={3}>
          <TextField
            id="street"
            label="Calle o dirección"
            className="lg:col-span-1"
            value={v.street}
            maxLength={200}
            placeholder="Ej. Av. Apoquindo"
            onChange={(street) => patch({ street })}
            error={err("street")}
          />
          <TextField
            id="number"
            label="Número"
            value={v.number}
            maxLength={20}
            placeholder="Ej. 4501"
            onChange={(number) => patch({ number })}
            error={err("number")}
          />
          <TextField
            id="letter"
            label="Letra"
            value={v.letter}
            maxLength={10}
            placeholder="Ej. B"
            onChange={(letter) => patch({ letter })}
            error={err("letter")}
          />
        </Grid>
        <TextField
          id="reference"
          label="Referencia o cercanía"
          value={v.reference}
          maxLength={200}
          placeholder="Ej. Frente al Parque Araucano"
          onChange={(reference) => patch({ reference })}
          error={err("reference")}
        />
      </Group>

      <Group title="Punto en el mapa" icon={LuLocateFixed} tone="green">
        <MapPicker
          candidates={candidates}
          value={
            v.latitude !== null && v.longitude !== null
              ? { lat: v.latitude, lng: v.longitude }
              : null
          }
          onChange={(p) => patch({ latitude: p?.lat ?? null, longitude: p?.lng ?? null })}
        />
        {err("latitude") ? <p className="text-danger text-xs">{err("latitude")}</p> : null}
        <p className="bg-surface-2 text-muted flex items-start gap-2 rounded-xl p-3 text-xs leading-relaxed">
          <LuLock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          La dirección exacta y las coordenadas se guardan en el CRM pero no se muestran en la web.
          Las personas ven la propiedad en el mapa de su zona.
        </p>
      </Group>
    </div>
  );
}
