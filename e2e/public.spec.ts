import { expect, test } from "@playwright/test";
import { waitForCaptcha } from "./helpers";
import { SEED_PROPERTY_SLUG } from "./users";

test.describe("web publica", () => {
  test("la home muestra portada, propiedades y contacto", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Casa de demostración/ })).toBeVisible();
    await expect(page.locator("#contacto")).toBeVisible();
  });

  test("la lista filtra por tipo", async ({ page }) => {
    await page.goto("/propiedades");
    await expect(page.getByRole("link", { name: /Casa de demostración/ })).toBeVisible();
    await page.goto("/propiedades?tipo=terreno");
    await expect(page.getByText("No encontramos propiedades con esos filtros.")).toBeVisible();
  });

  test("el detalle tiene metadatos y datos estructurados", async ({ page }) => {
    await page.goto(`/propiedades/${SEED_PROPERTY_SLUG}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Casa de demostración");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`/propiedades/${SEED_PROPERTY_SLUG}$`),
    );
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(JSON.parse(ld ?? "{}")["@type"]).toBe("RealEstateListing");
  });

  test("una propiedad inexistente responde 404", async ({ page }) => {
    // Con Cache Components la respuesta ya se envio en streaming (200): se exige noindex y mensaje de no encontrada.
    await page.goto("/propiedades/no-existe-xyz");
    await expect(page.getByText(/no encontrada|no existe/i).first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  });

  test("sitemap y robots", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toMatch(/\/propiedades\/[a-z0-9-]+<\/loc>/);
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /panel");
  });

  test("paginas legales visibles", async ({ page }) => {
    for (const [path, title] of [
      ["/terminos", "Términos y condiciones"],
      ["/privacidad", "Política de privacidad"],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    }
  });

  test("el formulario de contacto exige consentimiento y luego envia", async ({ page }) => {
    await page.goto(`/propiedades/${SEED_PROPERTY_SLUG}`);
    const form = page.locator("aside form");
    await form.getByLabel("Nombre").fill("Persona de Prueba");
    await form.getByLabel("Correo").fill(`e2e+${Date.now()}@example.com`);
    await form.getByLabel("Mensaje").fill("Quisiera coordinar una visita, gracias.");
    await waitForCaptcha(page, "aside form");

    await form.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(form.getByText("Debes aceptar para poder contactarte")).toBeVisible();

    // Tras un error el formulario se reinicia; se vuelve a completar la parte que no se conserva.
    await form.getByRole("checkbox").check();
    await waitForCaptcha(page, "aside form");
    await form.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(page.getByRole("status")).toContainText("Gracias");
  });
});
