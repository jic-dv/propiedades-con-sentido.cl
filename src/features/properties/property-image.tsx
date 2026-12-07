import { clientEnv } from "@/lib/env/client";
import { publicImageUrl, type ImageVariant } from "@/lib/storage/keys";

// <img> directo a R2: las variantes ya vienen en WebP y a su tamano. No se usa el optimizador de Next
// para no pagar transformaciones ni cargar el servidor.
export default function PropertyImage({
  prefix,
  variant,
  alt,
  title,
  width,
  height,
  className,
  priority = false,
}: {
  prefix: string;
  variant: ImageVariant;
  alt: string;
  /** Tooltip; por defecto el mismo texto alternativo. */
  title?: string;
  width?: number | null;
  height?: number | null;
  className?: string;
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={publicImageUrl(clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL, prefix, variant)}
      alt={alt}
      title={title ?? (alt || undefined)}
      width={width ?? undefined}
      height={height ?? undefined}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
