import Link from "next/link";
import { activityLabel, entityHref } from "./labels";

export type ActivityRow = {
  id: number;
  action: string;
  entity_type: string;
  entity_id: string | null;
  label: string | null;
  created_at: string;
  actor_id: string | null;
  actor: { first_name: string; last_name: string } | null;
};

export default function ActivityList({
  rows,
  currentUserId,
}: {
  rows: ActivityRow[];
  currentUserId: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="border-line text-muted rounded-2xl border border-dashed p-6 text-center">
        Aún no hay actividad.
      </p>
    );
  }
  return (
    <ol className="border-line divide-line shadow-card divide-y rounded-2xl border bg-white">
      {rows.map((r) => {
        const who =
          r.actor_id === currentUserId
            ? "Tú"
            : r.actor
              ? `${r.actor.first_name} ${r.actor.last_name}`
              : r.actor_id
                ? "Otro usuario"
                : "Sistema";
        const href = entityHref(r.action, r.entity_type, r.entity_id);
        return (
          <li
            key={r.id}
            className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 text-sm"
          >
            <span>
              <strong>{who}</strong> {activityLabel(r.action)}
              {r.label ? (
                <>
                  {" "}
                  {href ? (
                    <Link href={href} className="underline">
                      {r.label}
                    </Link>
                  ) : (
                    <em>{r.label}</em>
                  )}
                </>
              ) : href ? (
                <>
                  {" "}
                  <Link href={href} className="underline">
                    ver
                  </Link>
                </>
              ) : null}
            </span>
            <time dateTime={r.created_at} className="text-muted">
              {new Date(r.created_at).toLocaleString("es-CL", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </time>
          </li>
        );
      })}
    </ol>
  );
}
