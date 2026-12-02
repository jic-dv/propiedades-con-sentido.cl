import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { SEED_PROPERTY_SLUG } from "./users";

const PAGES = [
  "/",
  "/propiedades",
  "/administracion",
  "/inversiones",
  `/propiedades/${SEED_PROPERTY_SLUG}`,
  "/terminos",
  "/privacidad",
  "/ingresar",
  "/registro",
  "/recuperar-contrasena",
];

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
