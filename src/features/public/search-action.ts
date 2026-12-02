"use server";

import { z } from "zod";
import { currencies, operations, propertyTypes } from "@/features/properties/constants";
import { PROPERTY_SORTS, listProperties, type PublicProperty } from "./queries";

const searchSchema = z.object({
  operation: z.enum(operations).optional(),
  type: z.enum(propertyTypes).optional(),
  communeId: z.number().int().positive().optional(),
  currency: z.enum(currencies).optional(),
  minPrice: z.number().min(0).max(99_999_999_999).optional(),
  maxPrice: z.number().min(0).max(99_999_999_999).optional(),
  minBedrooms: z.number().int().min(1).max(10).optional(),
  sort: z.enum(PROPERTY_SORTS).optional(),
  page: z.number().int().min(1).max(1000),
});

export type PropertySearch = z.input<typeof searchSchema>;
export type SearchResult = { ok: true; rows: PublicProperty[]; total: number } | { ok: false };

/** Busqueda publica sin sesion: solo lee propiedades publicadas (RLS anonima) a traves de la consulta en cache. */
export async function searchPropertiesAction(input: unknown): Promise<SearchResult> {
  const parsed = searchSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { rows, total } = await listProperties(parsed.data);
  return { ok: true, rows, total };
}
