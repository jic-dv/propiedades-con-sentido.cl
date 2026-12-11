import "server-only";
import { stat } from "node:fs/promises";
import path from "node:path";
import { can, type AuthUser } from "@/lib/auth/dal";
import {
  AUDIENCE_PERMISSIONS,
  TUTORIALS,
  TUTORIAL_DIRS,
  type Audience,
  type Tutorial,
} from "./videos";

/** ¿Puede esta persona ver los tutoriales de ese publico? (basta uno de los permisos del grupo). */
export function canSeeAudience(user: AuthUser, audience: Audience): boolean {
  return AUDIENCE_PERMISSIONS[audience].some((p) => can(user, p));
}

/** Tutoriales que le corresponden: el administrador ve los suyos y los de ejecutivos; el ejecutivo, solo los suyos. */
export function visibleTutorials(user: AuthUser): Tutorial[] {
  return TUTORIALS.filter((t) => canSeeAudience(user, t.audience));
}

/**
 * Lo mismo, pero solo los videos cuyo archivo existe en el servidor. Los videos pesan cientos de MB y no viajan
 * en el repositorio, asi que donde aun no se hayan subido el modulo no muestra reproductores rotos.
 */
export async function availableTutorials(user: AuthUser): Promise<Tutorial[]> {
  const list = visibleTutorials(user);
  const present = await Promise.all(
    list.map((t) =>
      stat(path.join(process.cwd(), TUTORIAL_DIRS[t.audience], t.file)).then(
        (s) => s.isFile(),
        () => false,
      ),
    ),
  );
  return list.filter((_, i) => present[i]);
}
