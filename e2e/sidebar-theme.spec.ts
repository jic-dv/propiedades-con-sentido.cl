import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { USERS } from "./users";

// `white`: texto blanco por decision de marca (azul, verde, fucsia y naranja); no se mide el contraste, se exige el blanco.
const THEMES: { label: string; bg: string; white?: boolean }[] = [
  { label: "Azul (por defecto)", bg: "rgb(0, 140, 233)", white: true },
  { label: "Verde", bg: "rgb(71, 168, 62)", white: true },
  { label: "Fucsia", bg: "rgb(237, 38, 144)", white: true },
  { label: "Gris claro", bg: "rgb(156, 163, 175)" },
  { label: "Naranja", bg: "rgb(243, 130, 29)", white: true },
  { label: "Gris oscuro", bg: "rgb(55, 65, 81)" },
  { label: "Carbón", bg: "rgb(31, 41, 55)" },
];

for (const who of ["admin", "broker"] as const) {
  test.describe(`color del menu: ${who}`, () => {
    test.use({ storageState: USERS[who].state });

    test("la paleta cambia el menu, se recuerda y mantiene el contraste", async ({
      page,
      context,
    }) => {
      test.setTimeout(120_000);
      await page.goto("/panel");
      const aside = page.locator("aside[data-collapsed]");
      await expect(aside).toBeVisible();
      // Logo oficial (imagen) sobre placa blanca con la leyenda cruzada por lineas.
      await expect(aside.getByRole("img", { name: /Propiedades con Sentido/ })).toBeVisible();
      await expect(aside.getByText("Corredora boutique")).toBeVisible();

      await page.getByRole("button", { name: "Cambiar color del menú" }).click();
      for (const t of THEMES) {
        await page.getByRole("radio", { name: t.label }).click();
        await expect(aside).toHaveCSS("background-color", t.bg);
        if (t.white) {
          await expect(aside).toHaveCSS("color", "rgb(255, 255, 255)");
          continue;
        }
        const results = await new AxeBuilder({ page })
          .include("aside[data-collapsed]")
          .withRules(["color-contrast"])
          .analyze();
        expect(
          results.violations.map((v) => `${v.id} ${v.nodes[0]?.target.join(" ")}`),
          t.label,
        ).toEqual([]);
      }

      // Se recuerda: tras recargar sigue el ultimo color elegido.
      await page.reload();
      await expect(page.locator("aside[data-collapsed]")).toHaveCSS(
        "background-color",
        "rgb(31, 41, 55)",
      );
      // Dejar el valor por defecto para no afectar otras pruebas.
      await context.clearCookies({ name: "pcs-sidebar-theme" });
    });
  });
}
