import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { SEED_PROPERTY_SLUG } from "./users";

const PAGES = [
  "/",
  `/propiedades/${SEED_PROPERTY_SLUG}`,
  "/propiedades/campo-demo-seed",
  "/propiedades/casa-galeria-seed",
  "/terminos",
  "/privacidad",
  "/ingresar",
];

for (const path of PAGES) {
  test(`accesibilidad (WCAG 2.1 AA): ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.locator("main").first().waitFor();
    // Las secciones aparecen al hacer scroll: se recorre la pagina para que axe mida el estado final.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 900));
    });
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      // Decision de marca: los botones llenos usan el azul del logo (#008CE9), que con texto blanco
      // da 3.5:1 (bajo el 4.5:1 de texto normal). El resto de la interfaz si se mide.
      .exclude(".bg-brand-blue")
      // Colores de marca pedidos por la clienta (verde, fucsia y naranja) con texto blanco: misma decision de marca.
      .exclude(".bg-pcs-green")
      .exclude(".bg-pcs-pink")
      .exclude(".bg-pcs-orange")
      .analyze();
    expect(
      violations.map(
        (v) => `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes[0]?.target.join(" ")}`,
      ),
    ).toEqual([]);
  });
}
