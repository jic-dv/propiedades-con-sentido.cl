import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { USERS } from "./users";

const PAGES = [
  "/panel",
  "/panel/propiedades",
  "/panel/propiedades?vista=grilla",
  "/panel/propiedades/nueva",
  "/panel/clientes",
  "/panel?tab=actividad",
  "/panel?tab=mensajes",
  "/panel/mensajes",
  "/panel/solicitudes-contacto",
  "/panel/clientes/nuevo",
  "/panel/actividad",
  "/panel/contenidos",
  "/panel/contenidos/inicio/hero",
  "/panel/usuarios",
  "/panel/usuarios/nuevo",
  "/panel/roles",
  "/panel/soporte",
  "/panel/soporte/nuevo",
];

test.use({ storageState: USERS.admin.state });

for (const path of PAGES) {
  test(`accesibilidad (WCAG 2.1 AA): ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.locator("main").first().waitFor();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      violations.map(
        (v) => `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes[0]?.target.join(" ")}`,
      ),
    ).toEqual([]);
  });
}
