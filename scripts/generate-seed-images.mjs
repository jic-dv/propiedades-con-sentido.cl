// Genera 5 imagenes FICTICIAS (ilustraciones) para la propiedad de demostracion del seed local.
// Salida: supabase/seed-images/properties/{propiedad}/{imagen}/{large,thumb}.webp (mismo formato que R2).
// Uso: node scripts/generate-seed-images.mjs <ruta-a-sharp>
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const sharp = require(process.argv[2] ?? "sharp");

const PROPERTY = "a0000000-0000-4000-8000-000000000501";
const IMAGES = [
  "a0000000-0000-4000-8000-0000000005a1",
  "a0000000-0000-4000-8000-0000000005a2",
  "a0000000-0000-4000-8000-0000000005a3",
  "a0000000-0000-4000-8000-0000000005a4",
  "a0000000-0000-4000-8000-0000000005a5",
];

const W = 1600;
const H = 1000;
const tag = `<text x="${W - 28}" y="${H - 26}" text-anchor="end" font-family="sans-serif" font-size="26" fill="#fff" fill-opacity=".75">Imagen ficticia</text>`;

const scenes = [
  // 1. Fachada con vista al lago
  `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb8e8"/><stop offset="1" stop-color="#e9f3fb"/></linearGradient></defs>
   <rect width="${W}" height="${H}" fill="url(#s)"/>
   <path d="M0 520 L260 340 L520 500 L780 300 L1100 520 L1380 360 L1600 520 V640 H0Z" fill="#6f8f7a"/>
   <rect y="620" width="${W}" height="380" fill="#4f7d4a"/>
   <rect x="0" y="640" width="${W}" height="120" fill="#3b6f9a" fill-opacity=".85"/>
   <rect x="430" y="470" width="740" height="320" fill="#f3ead8"/>
   <path d="M390 480 L800 300 L1210 480Z" fill="#35465c"/>
   <rect x="520" y="560" width="150" height="170" fill="#8fc4e8"/><rect x="930" y="560" width="150" height="170" fill="#8fc4e8"/>
   <rect x="745" y="590" width="110" height="200" fill="#7a5a3a"/>
   ${tag}`,
  // 2. Living
  `<rect width="${W}" height="${H}" fill="#efe6d6"/>
   <rect y="720" width="${W}" height="280" fill="#b58b5e"/>
   <rect x="260" y="140" width="1080" height="520" fill="#a9d3f0"/><path d="M260 540 L560 330 L820 480 L1100 280 L1340 420 V660 H260Z" fill="#6f8f7a"/>
   <rect x="250" y="130" width="1100" height="540" fill="none" stroke="#fff" stroke-width="22"/><line x1="800" y1="130" x2="800" y2="670" stroke="#fff" stroke-width="16"/>
   <rect x="330" y="600" width="760" height="190" rx="46" fill="#3d5a73"/><rect x="330" y="540" width="760" height="110" rx="46" fill="#4a6c8a"/>
   <rect x="1180" y="640" width="260" height="30" fill="#7a5a3a"/><rect x="1200" y="670" width="20" height="120" fill="#7a5a3a"/><rect x="1400" y="670" width="20" height="120" fill="#7a5a3a"/>
   ${tag}`,
  // 3. Cocina
  `<rect width="${W}" height="${H}" fill="#f4f1ec"/>
   <rect y="700" width="${W}" height="300" fill="#cfc7b8"/>
   <rect x="120" y="120" width="1360" height="200" fill="#ffffff"/><rect x="120" y="120" width="1360" height="200" fill="none" stroke="#d8d2c6" stroke-width="6"/>
   <rect x="120" y="470" width="1360" height="260" fill="#35465c"/><rect x="120" y="440" width="1360" height="42" fill="#e9e5dc"/>
   <circle cx="420" cy="580" r="40" fill="#2a3646"/><circle cx="560" cy="580" r="40" fill="#2a3646"/>
   <rect x="900" y="520" width="300" height="140" fill="#2a3646"/>
   <rect x="300" y="640" width="1000" height="200" fill="#e9e5dc"/><rect x="300" y="620" width="1000" height="28" fill="#fff"/>
   ${tag}`,
  // 4. Terraza con vista
  `<defs><linearGradient id="s2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b982"/><stop offset=".55" stop-color="#f6dcc4"/><stop offset="1" stop-color="#cfe4f2"/></linearGradient></defs>
   <rect width="${W}" height="${H}" fill="url(#s2)"/>
   <circle cx="1180" cy="330" r="90" fill="#fff3d6"/>
   <path d="M0 470 L300 330 L600 450 L920 300 L1250 460 L1600 340 V620 H0Z" fill="#5d7f8f"/>
   <rect y="560" width="${W}" height="200" fill="#3b6f9a"/>
   <rect y="720" width="${W}" height="280" fill="#a8825a"/>
   <rect x="0" y="690" width="${W}" height="26" fill="#6b4f33"/>
   <rect x="200" y="560" width="14" height="140" fill="#6b4f33"/><rect x="560" y="560" width="14" height="140" fill="#6b4f33"/><rect x="920" y="560" width="14" height="140" fill="#6b4f33"/><rect x="1280" y="560" width="14" height="140" fill="#6b4f33"/>
   <rect x="620" y="780" width="420" height="120" rx="30" fill="#e7d9c2"/>
   ${tag}`,
  // 5. Dormitorio
  `<rect width="${W}" height="${H}" fill="#e9eef3"/>
   <rect y="730" width="${W}" height="270" fill="#c9b79c"/>
   <rect x="1050" y="150" width="380" height="380" fill="#a9d3f0"/><rect x="1040" y="140" width="400" height="400" fill="none" stroke="#fff" stroke-width="18"/>
   <rect x="250" y="470" width="760" height="300" rx="30" fill="#f7f4ee"/><rect x="250" y="400" width="760" height="140" rx="30" fill="#4a6c8a"/>
   <rect x="290" y="450" width="280" height="110" rx="40" fill="#fff"/><rect x="690" y="450" width="280" height="110" rx="40" fill="#fff"/>
   <rect x="250" y="690" width="760" height="110" fill="#35465c"/>
   <rect x="1070" y="600" width="160" height="190" fill="#7a5a3a"/>
   ${tag}`,
];

for (const [i, body] of scenes.entries()) {
  const svg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`,
  );
  const dir = join("supabase", "seed-images", "properties", PROPERTY, IMAGES[i]);
  mkdirSync(dir, { recursive: true });
  const base = sharp(svg);
  writeFileSync(
    join(dir, "large.webp"),
    await base.clone().resize(W, H).webp({ quality: 80 }).toBuffer(),
  );
  writeFileSync(
    join(dir, "thumb.webp"),
    await base.clone().resize(480, 300).webp({ quality: 72 }).toBuffer(),
  );
}
console.log("Imagenes generadas:", scenes.length);
