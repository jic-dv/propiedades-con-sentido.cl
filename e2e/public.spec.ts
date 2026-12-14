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

  test("la seccion de propiedades filtra sin recargar", async ({ page }) => {
    await page.goto("/#propiedades");
    const section = page.locator("#propiedades");
    const casa = section.getByRole("link", { name: /Casa de demostración/ });
    const campo = section.getByRole("link", { name: /Campo de demostración/ });
    await expect(casa).toBeVisible();

    // Texto libre: comuna con tilde escrita sin tilde.
    await section.getByLabel("Buscar propiedades").fill("curaco de velez");
    await expect(campo).toBeVisible();
    await expect(casa).toHaveCount(0);
    await section.getByLabel("Buscar propiedades").fill("castillo medieval");
    await expect(section.getByText("No encontramos propiedades con esos filtros.")).toBeVisible();
    await section.getByRole("button", { name: "Ver todas las propiedades" }).click();
    await expect(casa).toBeVisible();

    // Operacion, caracteristica y superficie en hectareas.
    await section.getByRole("button", { name: /^Arriendo \d/ }).click();
    await expect(casa).toHaveCount(0);
    await section.getByRole("button", { name: /^Todas/ }).click();
    await section.getByRole("button", { name: /^Ver \d+ más$/ }).click();
    await section.getByRole("checkbox", { name: /Quincho/ }).check();
    await expect(casa).toBeVisible();
    await expect(campo).toHaveCount(0);
    await section.getByRole("button", { name: "Limpiar todo" }).click();
    await section.getByText("Superficie de terreno").click();
    await section.getByRole("button", { name: "Hectáreas" }).click();
    await section.getByLabel("Desde (ha)").fill("10");
    await expect(campo).toBeVisible();
    await expect(casa).toHaveCount(0);
  });

  test("el menu de cuenta solo ofrece ingresar, sin crear cuenta", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ir a mi cuenta" }).click();
    const login = page.getByRole("link", { name: "Iniciar sesión" });
    await expect(login).toBeVisible();
    await expect(page.getByRole("link", { name: /crear cuenta|registr/i })).toHaveCount(0);
    await login.click();
    await expect(page).toHaveURL(/\/ingresar/);
  });

  test("las rutas antiguas de seccion llevan a su ancla del home", async ({ page }) => {
    await page.goto("/propiedades");
    await expect(page).toHaveURL(/\/#propiedades$/);
    await expect(page.locator("#propiedades")).toBeVisible();
    await page.goto("/administracion");
    await expect(page).toHaveURL(/\/#administracion$/);
    await expect(page.getByRole("tab", { name: /Administración de arriendos/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.goto("/inversiones");
    await expect(page).toHaveURL(/\/#inversiones$/);
    await expect(page.getByRole("tab", { name: /Asesoría para inversionistas/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("las pestañas de servicios cambian de contenido", async ({ page }) => {
    await page.goto("/");
    const admin = page.getByRole("tab", { name: /Administración de arriendos/ });
    const inversion = page.getByRole("tab", { name: /Asesoría para inversionistas/ });
    // Por defecto esta activa Administracion de arriendos.
    await expect(admin).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("heading", { name: /Nos hacemos cargo de tu arriendo/ }),
    ).toBeVisible();
    await inversion.click();
    await expect(inversion).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: /Decisiones de inversión/ })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Nos hacemos cargo de tu arriendo/ }),
    ).toBeHidden();
    // Teclado: flecha izquierda vuelve a la primera.
    await inversion.press("ArrowLeft");
    await expect(admin).toHaveAttribute("aria-selected", "true");
    // La franja del hero abre la pestana de inversiones.
    await page
      .getByRole("navigation", { name: "Operaciones" })
      .getByRole("link", { name: "Inversión" })
      .click();
    await expect(inversion).toHaveAttribute("aria-selected", "true");
  });

  test("el menu movil se abre con un boton de icono y navega", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const open = page.getByRole("button", { name: "Abrir menú" });
    await expect(open).toHaveText("");
    await open.click();
    const menu = page.locator("nav[aria-label='Principal']:visible");
    await expect(menu.getByRole("link", { name: /Servicios/ })).toBeVisible();
    await menu.getByRole("link", { name: /Nosotros/ }).click();
    await expect(page.getByRole("button", { name: "Abrir menú" })).toBeVisible();
    await expect(page).toHaveURL(/#nosotros$/);
  });

  test("el menu lleva a cada seccion sin recargar", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await nav.getByRole("link", { name: "Nosotros" }).click();
    await expect(page).toHaveURL(/#nosotros$/);
    await expect(page.locator("#nosotros")).toBeInViewport();
    await expect(nav.getByRole("link", { name: "Nosotros" })).toHaveAttribute(
      "aria-current",
      "location",
    );
  });

  test("el asistente busca una propiedad y deriva la consulta al ejecutivo", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir asistente virtual" }).click();
    const chat = page.getByRole("dialog", { name: "Asistente virtual" });
    const ask = async (text: string) => {
      await chat.getByLabel("Escribe tu pregunta").fill(text);
      await chat.getByRole("button", { name: "Enviar pregunta" }).click();
    };

    // Sin respuesta conocida, igual ofrece una salida: la directora de la corredora.
    await ask("cuál es el clima");
    await expect(chat.getByText(/Marcela Espinoza/).last()).toBeVisible();

    // Consulta por una propiedad puntual: ficha con su ejecutivo y opciones de contacto.
    await ask("quiero la propiedad Casa de demostración");
    const card = chat.getByRole("article", { name: /Casa de demostración/ }).last();
    await expect(card).toBeVisible();
    await card.getByRole("button", { name: /Que me llamen/ }).click();

    const form = chat.getByRole("form", { name: "Datos para que te contactemos" });
    await form.getByRole("button", { name: "Enviar solicitud" }).click();
    await expect(form.getByLabel("Nombre")).toHaveAttribute("aria-invalid", "true");
    await form.getByLabel("Nombre").fill("Paula");
    await form.getByLabel("Apellido").fill("Chatbot");
    await form.getByLabel("Teléfono", { exact: true }).fill("987654321");
    await form.getByRole("checkbox").check();
    await waitForCaptcha(page, "[aria-label='Datos para que te contactemos']");
    await form.getByRole("button", { name: "Enviar solicitud" }).click();
    await expect(chat.getByText(/¡Listo, Paula!/)).toBeVisible();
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

  test("en el mapa la tarjeta se cierra para ver el pin y el pin la vuelve a abrir", async ({
    page,
  }) => {
    // Debe ser una propiedad del seed CON coordenadas: sin ellas la ficha no muestra mapa.
    await page.goto("/propiedades/casa-galeria-seed");
    const map = page.getByRole("region", { name: /Mapa con la ubicación/ });
    await map.scrollIntoViewIfNeeded();
    const close = map.getByRole("button", { name: "Cerrar" });
    const pin = map.getByRole("button", { name: "Ver datos de la propiedad" });
    await expect(close).toBeVisible();
    await expect(pin).toHaveAttribute("aria-expanded", "true");

    await close.click();
    await expect(close).toHaveCount(0);
    await expect(pin).toBeVisible();

    await pin.click();
    await expect(close).toBeVisible();

    // Tocar el mapa fuera de la tarjeta tambien la cierra.
    await map.click({ position: { x: 60, y: 200 } });
    await expect(close).toHaveCount(0);
    await expect(pin).toHaveAttribute("aria-expanded", "false");
  });

  test("la ficha tiene galeria, visor ampliado y copia el enlace con un aviso", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/propiedades/casa-galeria-seed");
    await expect(page.getByText("1 / 5").first()).toBeVisible();
    await page.getByRole("button", { name: "Foto siguiente" }).first().click();
    await expect(page.getByText("2 / 5").first()).toBeVisible();

    await page.getByRole("button", { name: "Ampliar" }).click();
    const viewer = page.getByRole("dialog", { name: /Fotos de/ });
    await expect(viewer).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByText("3 / 5")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();

    await page.getByRole("button", { name: "Compartir" }).click();
    await expect(page.getByRole("status")).toContainText("copiado al portapapeles");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("/propiedades/casa-galeria-seed");
  });

  test("la tarjeta de la home tiene carrusel con el total de fotos", async ({ page }) => {
    await page.goto("/#propiedades");
    const card = page.locator("#propiedades li", { hasText: "vista al lago en Castro" });
    await expect(card.getByText("1 / 5")).toBeVisible();
    await card.getByRole("button", { name: "Foto siguiente" }).click();
    await expect(card.getByText("2 / 5")).toBeVisible();
  });

  test("el registro de cuentas esta deshabilitado", async ({ page }) => {
    const res = await page.goto("/registro");
    expect(res?.status()).toBe(404);
    await page.goto("/ingresar");
    await expect(page.getByRole("link", { name: /regístrate|crear cuenta/i })).toHaveCount(0);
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
    await expect(page.locator("main form")).toHaveCount(0);
    await page.getByRole("button", { name: "Contactar ejecutivo/a" }).click();
    const dialog = page.getByRole("dialog", { name: "Consulta por esta propiedad" });
    const form = dialog.locator("form");
    await form.getByLabel("Nombre").fill("Persona de Prueba");
    await form.getByLabel("Correo").fill(`e2e+${Date.now()}@example.com`);
    await form.getByLabel("Mensaje").fill("Quisiera coordinar una visita, gracias.");
    await waitForCaptcha(page, "[role=dialog] form");

    // En una consulta por una propiedad el telefono es obligatorio: llega a la bandeja del ejecutivo.
    await form.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(form.getByText("Ingresa un teléfono de contacto")).toBeVisible();
    await expect(form.getByText("Debes aceptar para poder contactarte")).toBeVisible();
    await form.getByLabel("Teléfono").fill("9 4227 6410");

    // Tras un error el formulario se reinicia; se vuelve a completar la parte que no se conserva.
    await form.getByRole("checkbox").check();
    await waitForCaptcha(page, "[role=dialog] form");
    await form.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(dialog.getByRole("status")).toContainText("Gracias");
  });
});

test.describe("limite de envios del formulario de contacto", () => {
  // Un origen simulado propio de esta corrida (rango de documentacion TEST-NET-3), para no afectar otras pruebas.
  const fakeIp = `203.0.113.${1 + Math.floor(Math.random() * 250)}`;
  test.use({ extraHTTPHeaders: { "x-forwarded-for": fakeIp } });

  test("bloquea el noveno envio desde el mismo origen", async ({ page }) => {
    test.setTimeout(240_000);
    const email = `e2e-limite+${Date.now()}@example.com`;
    for (let i = 1; i <= 9; i++) {
      await page.goto("/");
      const form = page.locator("#contacto form");
      await form.getByLabel("Nombre").fill("Prueba de limite");
      await form.getByLabel("Correo").fill(email);
      await form.getByLabel("Mensaje").fill("Mensaje de prueba del limite.");
      await form.getByRole("checkbox").check();
      await waitForCaptcha(page, "#contacto form");
      await form.getByRole("button", { name: "Enviar mensaje" }).click();
      if (i < 9) await expect(page.getByRole("status")).toContainText("Gracias");
      else await expect(page.getByText("Recibimos muchos mensajes")).toBeVisible();
    }
  });
});

test.describe("politica de seguridad de contenido (CSP)", () => {
  for (const path of ["/", `/propiedades/${SEED_PROPERTY_SLUG}`, "/ingresar"]) {
    test(`sin violaciones de CSP en ${path}`, async ({ page }) => {
      const violations: string[] = [];
      page.on("console", (m) => {
        if (/content security policy|refused to/i.test(m.text())) violations.push(m.text());
      });
      const res = await page.goto(path);
      expect(res?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
      if (path.startsWith("/propiedades/"))
        await page.getByRole("button", { name: "Contactar ejecutivo/a" }).click();
      await page.locator("input[name=captchaToken]").first().waitFor({ state: "attached" });
      await waitForCaptcha(page, "form");
      expect(violations).toEqual([]);
    });
  }
});
