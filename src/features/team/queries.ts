import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { teamTitleLabel } from "./constants";

export type PublicTeamMember = {
  id: string;
  firstName: string;
  lastName: string;
  photoKey: string | null;
  avatarKey: string | null;
  /** Cargo tal como lo escribio la administracion. */
  title: string;
  communes: string[];
  email: string | null;
  form: boolean;
};

/**
 * Equipo visible en la web. Se lee en el servidor con la clave de servicio y solo con las columnas
 * autorizadas: jamas el telefono ni el correo personal. Solo cuentas activas y verificadas.
 */
export async function listPublicTeam(): Promise<PublicTeamMember[]> {
  // En cache por horas para que la CDN sirva la portada sin ir al servidor. Guardar el equipo invalida "cms", y
  // activar, desactivar, borrar o editar una cuenta (nombre, cargo, foto) invalida "team": se ve al instante.
  "use cache";
  cacheLife("hours");
  cacheTag("cms");
  cacheTag("team");
  const { data } = await createAdminClient()
    .from("profiles")
    .select(
      "id, first_name, last_name, avatar_key, team_photo_key, team_title, team_communes, team_email, team_form",
    )
    .eq("status", "active")
    .not("team_verified_at", "is", null)
    .order("team_position", { ascending: true })
    .order("first_name", { ascending: true });
  return (data ?? []).flatMap((p) =>
    p.team_title
      ? [
          {
            id: p.id,
            firstName: p.first_name,
            lastName: p.last_name,
            photoKey: p.team_photo_key,
            avatarKey: p.avatar_key,
            title: teamTitleLabel(p.team_title),
            communes: p.team_communes,
            email: p.team_email,
            form: p.team_form,
          },
        ]
      : [],
  );
}

const ADMIN_SELECT =
  "id, first_name, last_name, email, avatar_key, team_photo_key, status, team_verified_at, team_title, team_communes, team_code, team_email, team_form, team_position";

export async function listTeamMembers(f: { q?: string; page: number; size: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select(ADMIN_SELECT, { count: "exact" })
    .not("team_verified_at", "is", null)
    .order("team_position", { ascending: true })
    .order("first_name", { ascending: true })
    .range((f.page - 1) * f.size, f.page * f.size - 1);
  if (f.q) {
    query = query.or(
      `first_name.ilike.%${f.q}%,last_name.ilike.%${f.q}%,team_code.ilike.%${f.q}%,team_email.ilike.%${f.q}%`,
    );
  }
  const { data, count } = await query;
  return { rows: data ?? [], count: count ?? 0 };
}

export type TeamMemberRow = Awaited<ReturnType<typeof listTeamMembers>>["rows"][number];

export async function getTeamMember(id: string) {
  const { data } = await (
    await createClient()
  )
    .from("profiles")
    .select(ADMIN_SELECT)
    .eq("id", id)
    .maybeSingle();
  return data;
}

/** Usuarios activos que aun no estan en el equipo: candidatos para agregar. */
export async function listCandidates() {
  const { data } = await (
    await createClient()
  )
    .from("profiles")
    .select("id, first_name, last_name, email")
    .eq("status", "active")
    .is("team_verified_at", null)
    .order("first_name", { ascending: true })
    .limit(500);
  return data ?? [];
}
