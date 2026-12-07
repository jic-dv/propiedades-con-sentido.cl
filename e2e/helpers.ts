import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

/**
 * Espera a que Turnstile (claves de prueba) entregue su token antes de enviar un formulario. El widget se carga
 * cuando el formulario se acerca a la pantalla, por eso primero se lleva a la vista.
 */
export async function waitForCaptcha(page: Page, scope = "form") {
  const input = page.locator(`${scope} input[name="captchaToken"]`).first();
  await input.waitFor({ state: "attached" });
  await input.locator("xpath=..").scrollIntoViewIfNeeded();
  await expect(input).not.toHaveValue("", { timeout: 20_000 });
}

export async function login(page: Page, email: string, password: string) {
  await page.goto("/ingresar");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await waitForCaptcha(page);
  await page.getByRole("button", { name: "Ingresar" }).click();
}

// --- Imagenes de prueba generadas al vuelo (sin archivos binarios en el repositorio) ---

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** PNG de color liso, valido y decodificable por el navegador. */
export function makePng(
  width = 64,
  height = 48,
  rgb: [number, number, number] = [0, 140, 233],
): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const head = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([head, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8 bits por canal
  ihdr[9] = 2; // RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array(width).fill(rgb).flat())]);
  const raw = Buffer.concat(Array(height).fill(row));
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { deflateSync } = require("node:zlib") as typeof import("node:zlib");
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
