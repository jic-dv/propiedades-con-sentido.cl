import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { LAND_TYPES } from "@/features/properties/constants";
import { getIndicators } from "@/features/indicators/queries";
import { listPublicTeam } from "@/features/team/queries";
import { TEAM_TITLES } from "@/features/team/constants";
import { createClient } from "@supabase/supabase-js";
import { clientEnv } from "@/lib/env/client";
import type { Database } from "@/types/database";
import { getSection } from "../queries";
import type { Knowledge } from "./engine";
import type { Faq } from "./match";

/** Cliente anonimo sin cookies: la RLS decide que es publico. */
function anon() {
  return createClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

/** Tope de propiedades que conoce el asistente (el plan permite 50; se deja holgura). */
const KB_PROPERTY_LIMIT = 500;

/**
 * Lo que sabe el asistente virtual: solo informacion publica de la web. Nunca telefonos ni correos personales,
 * codigos internos, propietarios ni direcciones exactas. El telefono del ejecutivo lo entrega el servidor recien
 * cuando el cliente deja sus datos (ver submitChatbotLeadAction).
 */
export async function getAssistantKnowledge(): Promise<Knowledge> {
  "use cache";
  cacheLife("minutes");
  cacheTag("properties");
  cacheTag("cms");

  const db = anon();
  const [{ data: rows }, { data: communeRows }, team, indicators] = await Promise.all([
    db
      .from("properties")
      .select(
        "id, slug, title, operation, type, price, currency, bedrooms, bathrooms, parking_spots, built_area_m2, land_area_m2, owner_id, commune:communes(name, region:regions(name))",
      )
      .eq("status", "publicada")
      .is("deleted_at", null)
      .order("published_at", { ascending: false })
      .limit(KB_PROPERTY_LIMIT),
    db.from("communes").select("name").limit(1000),
    listPublicTeam(),
    getIndicators(),
  ]);

  const ownerIds = [...new Set((rows ?? []).map((r) => r.owner_id))];
  const { data: brokers } = ownerIds.length
    ? await db.from("public_brokers").select("id, first_name, last_name").in("id", ownerIds)
    : { data: [] };
  const brokerName = new Map(
    (brokers ?? []).flatMap((b) =>
      b.id ? [[b.id, `${b.first_name ?? ""} ${b.last_name ?? ""}`.trim()] as const] : [],
    ),
  );

  const [faqSection, contact, about, services] = await Promise.all([
    getSection("asistente", "faq"),
    getSection("inicio", "contact"),
    getSection("inicio", "about"),
    getSection("inicio", "services"),
  ]);
  const c = faqSection.content;
  const faqs: Faq[] = [1, 2, 3, 4, 5, 6]
    .map((n) => ({
      question: c[`q${n}`] ?? "",
      answer: c[`a${n}`] ?? "",
      keywords: c[`k${n}`] ?? "",
      href: c[`l${n}`] ?? "",
    }))
    .filter((f) => f.question && f.answer);
  const SERVICE_HREF = [
    "/#servicios",
    "/#servicios",
    "/#administracion",
    "/#inversiones",
    "/#servicios",
  ];

  return {
    properties: (rows ?? []).map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      operation: r.operation,
      type: r.type,
      price: Number(r.price),
      currency: r.currency,
      bedrooms: r.bedrooms,
      bathrooms: r.bathrooms,
      parking: r.parking_spots,
      area: LAND_TYPES.has(r.type)
        ? (r.land_area_m2 ?? r.built_area_m2)
        : (r.built_area_m2 ?? r.land_area_m2),
      commune: r.commune?.name ?? null,
      region: r.commune?.region?.name ?? null,
      broker: brokerName.get(r.owner_id) || null,
    })),
    team: team.map((m) => ({
      name: `${m.firstName} ${m.lastName}`,
      title: TEAM_TITLES[m.title].label,
      communes: m.communes,
      email: m.email,
    })),
    communes: (communeRows ?? []).map((r) => r.name),
    contact: {
      email: contact.content.email ?? "",
      phone: contact.content.phone ?? "",
      address: contact.content.address ?? "",
    },
    director: {
      name: about.content.name || "Marcela Espinoza",
      role: about.content.role || "Directora de Propiedades con Sentido",
    },
    services: [1, 2, 3, 4, 5]
      .map((n, i) => ({
        title: services.content[`s${n}_title`] ?? "",
        text: services.content[`s${n}_text`] ?? "",
        href: SERVICE_HREF[i]!,
      }))
      .filter((s) => s.title),
    faqs,
    rates: { uf: indicators?.uf.value ?? null, usd: indicators?.dollar.value ?? null },
  };
}
