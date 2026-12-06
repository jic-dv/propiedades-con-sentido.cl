import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { USERS } from "./users";

const PAGES = [
  "/panel",
  "/panel/propiedades",
  "/panel/propiedades?vista=grilla",
  "/panel/propiedades/nueva",
  "/panel/clientes",
  "/panel?tab=mensajes",
  "/panel/solicitudes-contacto",
  "/panel/perfil",
  "/panel/clientes/nuevo",
  "/panel/contenidos",
  "/panel/contenidos/inicio/hero",
  "/panel/usuarios",
  "/panel/usuarios/nuevo",
  "/panel/roles",
  "/panel/soporte",
  "/panel/soporte/nuevo",
  "/panel/archivos",
  "/panel/archivos?tab=archivos&vista=grilla",
];

test.use({ storageState: USERS.admin.state });

for (const path of PAGES) {
  test(`accesibilidad (WCAG 2.1 AA): ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.locator("main").first().waitFor();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      // Decision de marca: los botones llenos usan el azul del logo (#008CE9), que con texto blanco
      // da 3.5:1 (bajo el 4.5:1 de texto normal). El resto de la interfaz si se mide.
      .exclude(".bg-brand-blue")
      // Colores de marca pedidos por la clienta: verde #47A83E (estados correctos) y fucsia #ED2690 (mensajes de
      // la administracion), con texto blanco o como color de nombre. Misma decision de marca que el azul.
      .exclude(".bg-pcs-green")
      .exclude(".bg-pcs-pink")
      .exclude(".text-pcs-green")
      .exclude(".text-pcs-pink")
      // Menu lateral en azul, verde, fucsia o naranja: texto blanco por decision de marca (ver sidebar-theme.ts).
      .exclude("[data-sb-brand]")
      .analyze();
    expect(
      violations.map(
        (v) => `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes[0]?.target.join(" ")}`,
      ),
    ).toEqual([]);
  });
}
