"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useEffect, useMemo, useRef } from "react";
import { LuLocateFixed, LuLock, LuMapPin } from "react-icons/lu";
import type { PropertyType } from "../constants";
import { buildFullAddress } from "../full-address";
import { reverseGeocodeAction, type GeocodeCandidate } from "../geocode-action";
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
  type,
}: StepProps<"location"> & Pick<Catalogs, "regions" | "communes"> & { type: PropertyType }) {
  const isApartment = type === "departamento";
  const err = (k: string) => errorOf(errors, `location.${k}`);
  const regionName = regions.find((r) => r.id === v.regionId)?.name;
  const communeName = communes.find((c) => c.id === v.communeId)?.name;
  const visibleCommunes = communes.filter((c) => c.regionId === v.regionId);

  // Lugares que consulta el mapa, del mas especifico al mas amplio: asi el punto aparece apenas se elige la region.
  const candidates = useMemo<GeocodeCandidate[]>(() => {
    // En un departamento el número es la unidad y no sirve para ubicar la calle.
    const street = [v.street, isApartment ? "" : [v.number, v.letter].filter(Boolean).join("")]
      .filter(Boolean)
      .join(" ");
    const area = [communeName, regionName, "Chile"].filter(Boolean).join(", ");
    const list: GeocodeCandidate[] = [];
    if (communeName && street) list.push({ q: `${street}, ${area}`, zoom: 17 });
    if (communeName && v.reference) list.push({ q: `${v.reference}, ${area}`, zoom: 16 });
    if (communeName) list.push({ q: area, zoom: 13 });
    if (regionName) list.push({ q: `${regionName}, Chile`, zoom: 8 });
    return list;
  }, [v.street, v.number, v.letter, v.reference, communeName, regionName, isApartment]);

  // Al mover el punto se vuelve a armar la dirección completa. Al editar, la guardada se respeta.
  const point = v.latitude === null || v.longitude === null ? "" : `${v.latitude},${v.longitude}`;
  const addressed = useRef(v.fullAddress ? point : "");
  const latest = useRef({ v, patch, commune: communeName, region: regionName, isApartment });
  useEffect(() => {
    latest.current = { v, patch, commune: communeName, region: regionName, isApartment };
  });
  useEffect(() => {
    if (!point || point === addressed.current) return;
    const t = setTimeout(async () => {
      addressed.current = point;
      const [lat, lng] = point.split(",").map(Number) as [number, number];
      const found = await reverseGeocodeAction(lat, lng).catch(() => null);
      const now = latest.current;
      const fullAddress = buildFullAddress(
        { ...now.v, commune: now.commune, region: now.region },
        found,
        now.isApartment,
      );
      now.patch({ fullAddress: fullAddress || null });
    }, 900);
    return () => clearTimeout(t);
  }, [point]);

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
            label="N° Depto/Unidad"
            value={v.number}
            maxLength={20}
            placeholder={isApartment ? "Ej. 1204" : "Número de la casa"}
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
          <TextField
            id="stage"
            label="Etapa"
            value={v.stage}
            maxLength={60}
            placeholder="Ej. 2"
            onChange={(stage) => patch({ stage })}
            error={err("stage")}
          />
          <TextField
            id="condominium"
            label="Condominio"
            value={v.condominium}
            maxLength={120}
            placeholder="Ej. Los Álamos"
            onChange={(condominium) => patch({ condominium })}
            error={err("condominium")}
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
        <TextField
          id="fullAddress"
          label="Dirección completa"
          value={v.fullAddress}
          maxLength={300}
          placeholder="Se completa al poner el punto en el mapa"
          hint="Se completa sola con el punto del mapa y puedes corregirla. Solo la ven quien publica la propiedad y la administración."
          onChange={(fullAddress) => patch({ fullAddress })}
          error={err("fullAddress")}
        />
        <p className="bg-surface-2 text-muted flex items-start gap-2 rounded-xl p-3 text-xs leading-relaxed">
          <LuLock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          La dirección exacta y las coordenadas se guardan en el CRM pero no se muestran en la web.
          Las personas ven la propiedad en el mapa de su zona.
        </p>
      </Group>
    </div>
  );
}
