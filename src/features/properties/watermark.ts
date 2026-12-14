// Marca de agua de las fotos: se aplica en el navegador, antes de subir. Lo que llega al servidor ya la trae.
export const WATERMARK_SRC = "/watermark/logo-pcs-corredora.png";
export const WATERMARK_OPACITY = 0.85;

/** Ancho del logo respecto de la foto y separacion del borde. Se escala igual en la foto y en su miniatura. */
const WIDTH_RATIO = 0.26;
const MARGIN_RATIO = 0.025;
const CARD_RATIO = 3 / 2;

/** Posicion y tamaño del logo en la esquina inferior derecha. */
export function watermarkRect(
  photoWidth: number,
  photoHeight: number,
  logoWidth: number,
  logoHeight: number,
) {
  const margin = Math.round(Math.min(photoWidth, photoHeight) * MARGIN_RATIO);
  // En fotos muy apaisadas el alto manda: el logo nunca ocupa mas de un quinto de la altura.
  const width = Math.round(
    Math.min(photoWidth * WIDTH_RATIO, (photoHeight / 5) * (logoWidth / logoHeight)),
  );
  const height = Math.round((width * logoHeight) / logoWidth);
  // Las tarjetas muestran las fotos recortadas a 3:2: en las fotos mas altas (4:3 de celular) el logo sube lo
  // justo para no quedar cortado.
  const cropped = Math.max(0, (photoHeight - photoWidth / CARD_RATIO) / 2);
  const bottom = margin + Math.round(Math.min(cropped, photoHeight * 0.06));
  return { x: photoWidth - width - margin, y: photoHeight - height - bottom, width, height };
}

let cached: Promise<ImageBitmap> | null = null;

export function loadWatermark(): Promise<ImageBitmap> {
  cached ??= fetch(WATERMARK_SRC)
    .then((res) => {
      if (!res.ok) throw new Error(`watermark ${res.status}`);
      return res.blob();
    })
    .then((blob) => createImageBitmap(blob))
    .catch((error) => {
      cached = null; // se vuelve a intentar la proxima vez
      throw error;
    });
  return cached;
}
