// Reconoce enlaces de video pegados en el CRM y los convierte en algo que la web puede reproducir: un archivo
// (reproductor propio del navegador) o un reproductor incrustado del servicio. Solo https y servicios conocidos:
// sus orígenes deben estar permitidos en la CSP (next.config.ts).

export type Video =
  | { kind: "file"; provider: string; src: string; poster: string | null }
  | { kind: "embed"; provider: string; src: string; vertical: boolean };

export const VIDEO_URL_MAX = 500;
export const VIDEO_PROVIDERS =
  "YouTube, Vimeo, Cloudinary, Google Drive, Loom, Dailymotion, TikTok, Instagram o un archivo .mp4 / .webm";

const FILE_EXT = /\.(mp4|webm|ogv|m4v|mov)$/i;

const embed = (provider: string, src: string, vertical = false): Video => ({
  kind: "embed",
  provider,
  src,
  vertical,
});

/** Cloudinary: se pide en H.264 (se ve en cualquier navegador, aunque el original sea HEVC) y con portada. */
function cloudinaryFile(url: URL): Video {
  const [head, tail] = url.pathname.split("/video/upload/");
  const base = `${url.origin}${head}/video/upload`;
  // Si el enlace ya trae transformaciones propias (antes de la versión), se respeta tal cual.
  if (!/^v\d+\//.test(tail!)) {
    return { kind: "file", provider: "Cloudinary", src: url.href, poster: null };
  }
  const name = tail!.replace(FILE_EXT, "");
  return {
    kind: "file",
    provider: "Cloudinary",
    src: `${base}/f_mp4,vc_h264,q_auto,c_limit,w_1280/${name}.mp4`,
    poster: `${base}/so_1,c_limit,w_1280,q_auto/${name}.jpg`,
  };
}

export function parseVideoUrl(value: string): Video | null {
  if (!value || value.length > VIDEO_URL_MAX) return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  const id = (v: string | null | undefined, pattern = /^[\w-]{5,}$/) =>
    v && pattern.test(v) ? v : null;

  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const short = parts[0] === "shorts";
    const key =
      host === "youtu.be"
        ? id(parts[0])
        : id(
            ["shorts", "embed", "live"].includes(parts[0] ?? "")
              ? parts[1]
              : url.searchParams.get("v"),
          );
    return key
      ? embed("YouTube", `https://www.youtube-nocookie.com/embed/${key}?rel=0`, short)
      : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const i = parts.findIndex((p) => /^\d+$/.test(p));
    if (i === -1) return null;
    const hash = url.searchParams.get("h") ?? id(parts[i + 1], /^[\da-f]{6,}$/);
    return embed(
      "Vimeo",
      `https://player.vimeo.com/video/${parts[i]}${hash ? `?h=${encodeURIComponent(hash)}` : ""}`,
    );
  }
  if (host === "drive.google.com") {
    const key = id(parts[0] === "file" && parts[1] === "d" ? parts[2] : url.searchParams.get("id"));
    return key ? embed("Google Drive", `https://drive.google.com/file/d/${key}/preview`) : null;
  }
  if (host === "loom.com") {
    const key = parts[0] === "share" || parts[0] === "embed" ? id(parts[1]) : null;
    return key ? embed("Loom", `https://www.loom.com/embed/${key}`) : null;
  }
  if (host === "dailymotion.com" || host === "dai.ly") {
    const key = id(host === "dai.ly" ? parts[0] : parts[0] === "video" ? parts[1] : null);
    return key ? embed("Dailymotion", `https://www.dailymotion.com/embed/video/${key}`) : null;
  }
  if (host === "tiktok.com") {
    const key = id(parts[1] === "video" ? parts[2] : null, /^\d+$/);
    return key ? embed("TikTok", `https://www.tiktok.com/embed/v2/${key}`, true) : null;
  }
  if (host === "instagram.com") {
    const key = ["reel", "p", "tv"].includes(parts[0] ?? "") ? id(parts[1]) : null;
    return key
      ? embed("Instagram", `https://www.instagram.com/${parts[0]}/${key}/embed`, true)
      : null;
  }
  if (host === "player.cloudinary.com" && parts[0] === "embed") {
    // El reproductor incrustado de Cloudinary muestra su logo: se reproduce el archivo con el reproductor propio.
    const cloud = url.searchParams.get("cloud_name");
    const publicId = url.searchParams.get("public_id");
    if (cloud && publicId && /^[\w-]+$/.test(cloud) && /^[\w./-]+$/.test(publicId)) {
      const base = `https://res.cloudinary.com/${cloud}/video/upload`;
      return {
        kind: "file",
        provider: "Cloudinary",
        src: `${base}/f_mp4,vc_h264,q_auto,c_limit,w_1280/${publicId}.mp4`,
        poster: `${base}/so_1,c_limit,w_1280,q_auto/${publicId}.jpg`,
      };
    }
    return embed("Cloudinary", url.href);
  }
  if (host === "res.cloudinary.com" && url.pathname.includes("/video/upload/")) {
    return cloudinaryFile(url);
  }
  return FILE_EXT.test(url.pathname)
    ? { kind: "file", provider: "Archivo de video", src: url.href, poster: null }
    : null;
}
