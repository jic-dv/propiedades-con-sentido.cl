import { clientEnv } from "@/lib/env/client";
import { avatarUrl, initialsOf } from "@/lib/storage/avatar";

/** Avatar circular: la foto si existe y, si no, las iniciales del nombre. */
export default function Avatar({
  avatarKey,
  firstName,
  lastName,
  className = "size-10 text-sm",
  tone = "brand",
}: {
  avatarKey?: string | null;
  firstName: string;
  lastName?: string | null;
  /** Tamano y tipografia (clases de Tailwind). */
  className?: string;
  /** "light": iniciales azules sobre blanco, para fondos de color. */
  tone?: "brand" | "light";
}) {
  const url = avatarUrl(clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL, avatarKey);
  const base = `grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold ${className}`;
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" aria-hidden="true" className={`${base} object-cover`} loading="lazy" />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${base} ${tone === "light" ? "text-accent bg-white" : "bg-brand-blue-text text-white"}`}
    >
      {initialsOf(firstName, lastName)}
    </span>
  );
}
