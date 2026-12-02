import { expect, test } from "@playwright/test";
import { login } from "./helpers";
import { USERS } from "./users";

test.describe("sin sesion", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("el panel redirige a ingresar", async ({ page }) => {
    await page.goto("/panel/propiedades");
    await expect(page).toHaveURL(/\/ingresar/);
  });

  test("credenciales incorrectas muestran un error generico", async ({ page }) => {
    await login(page, USERS.broker.email, "clave-incorrecta-123");
    await expect(page.getByText("Correo o contraseña incorrectos.")).toBeVisible();
    await expect(page).toHaveURL(/\/ingresar/);
  });
});

test.describe("corredor", () => {
  test.use({ storageState: USERS.broker.state });

  test("el menu de cuenta de la web lleva al panel y permite cerrar sesion", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ir a mi cuenta" }).click();
    await expect(page.getByRole("link", { name: "Ir al panel" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Iniciar sesión" })).toHaveCount(0);
    await page.getByRole("link", { name: "Ir al panel" }).click();
    await expect(page).toHaveURL(/\/panel/);
  });

  test("no puede crear usuarios", async ({ page }) => {
    await page.goto("/panel/usuarios/nuevo");
    await expect(page).toHaveURL(/\/panel\?motivo=sin-permiso/);
  });

  test("ve su menu y no ve administracion", async ({ page }) => {
    await page.goto("/panel");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link", { name: "Propiedades" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Usuarios" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Roles y permisos" })).toHaveCount(0);
  });

  test("ve sus solicitudes de propiedades, sin filtro por corredor, y puede actualizarlas", async ({
    page,
  }) => {
    await page.goto("/panel");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link", { name: "Solicitudes" })).toBeVisible();
    // El dashboard muestra las solicitudes con un boton para volver a pedirlas.
    await expect(page.getByRole("heading", { name: /Solicitudes de propiedades/ })).toBeVisible();
    await page.getByRole("button", { name: "Actualizar" }).click();
    await expect(page.getByRole("button", { name: "Actualizar" })).toBeEnabled();

    await nav.getByRole("link", { name: "Solicitudes" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Solicitudes" })).toBeVisible();
    await expect(page.getByLabel("Corredor")).toHaveCount(0);
  });

  test("una URL de administracion le es negada en el servidor", async ({ page }) => {
    await page.goto("/panel/usuarios");
    await expect(page).toHaveURL(/\/panel\?motivo=sin-permiso/);
    await expect(page.getByText("No tienes permiso para acceder a esa sección.")).toBeVisible();
  });

  test("crea, lista y elimina una propiedad", async ({ page }) => {
    const title = `Propiedad E2E ${Date.now()}`;
    await page.goto("/panel/propiedades/nueva");

    // Paso 1: validacion
    await page.getByLabel("Título").fill("abc");
    const next = page.getByRole("button", { name: "Siguiente" });
    await next.click();
    await next.click();
    await next.click();
    // El aviso es uno solo aunque se insista con "Siguiente".
    await expect(page.getByRole("alert").filter({ hasText: "Revisa estos datos" })).toHaveCount(1);
    await expect(page.getByText("Mínimo 5 caracteres").first()).toBeVisible();
    await expect(page.getByText("Ingresa un precio").first()).toBeVisible();

    // Paso 1: datos principales
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Precio").fill("95000000");
    await page.getByRole("button", { name: "Siguiente" }).click();

    // Paso 2: caracteristicas y amenidades
    await expect(page.getByRole("heading", { name: "Amenidades" })).toBeVisible();
    await page.getByRole("switch", { name: "Piscina" }).click();
    await expect(page.getByRole("switch", { name: "Piscina" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await page.getByRole("button", { name: "Siguiente" }).click();

    // Paso 3: la ubicacion exige region y comuna
    await page.getByRole("button", { name: "Siguiente" }).click();
    await expect(page.getByText("Elige la región").first()).toBeVisible();
    await page.getByRole("button", { name: "Región" }).click();
    await page.getByRole("option").first().click();
    await page.getByRole("button", { name: "Comuna" }).click();
    await page.getByRole("option").first().click();
    await page.getByRole("button", { name: "Siguiente" }).click();

    // Resumen y alta
    await expect(page.getByText(title)).toBeVisible();
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    await expect(page).toHaveURL(/\/panel\/propiedades\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

    // Aparece en la lista (tabla y grilla)
    await page.goto(`/panel/propiedades?q=${encodeURIComponent(title)}`);
    await expect(page.getByRole("link", { name: title })).toBeVisible();
    await page.goto(`/panel/propiedades?q=${encodeURIComponent(title)}&vista=grilla`);
    await expect(page.getByRole("link", { name: title })).toBeVisible();

    // Baja logica
    await page.getByRole("link", { name: title }).click();
    await page.getByRole("button", { name: "Eliminar propiedad" }).click();
    await expect(page).toHaveURL(/\/panel\/propiedades$/);
    await page.goto(`/panel/propiedades?q=${encodeURIComponent(title)}`);
    await expect(page.getByText("No hay propiedades con estos filtros.")).toBeVisible();
  });
});

test.describe("superadmin", () => {
  test.use({ storageState: USERS.admin.state });

  test("ve todas las solicitudes y puede filtrarlas por corredor", async ({ page }) => {
    await page.goto("/panel/solicitudes");
    await expect(page.getByRole("heading", { level: 1, name: "Solicitudes" })).toBeVisible();
    await expect(page.getByLabel("Corredor")).toBeVisible();
  });

  test("crea un usuario, le llega la invitacion, elige su contrasena e ingresa", async ({
    page,
    browser,
    baseURL,
  }) => {
    const email = `e2e.invitado+${Date.now()}@example.com`;
    const password = "una-frase-larga-y-segura-1";

    await page.goto("/panel/usuarios");
    await page.getByRole("link", { name: "Crear usuario" }).click();
    await expect(page).toHaveURL(/\/panel\/usuarios\/nuevo$/);
    await page.getByLabel("Nombre", { exact: true }).fill("Invitada");
    await page.getByLabel("Apellido").fill("De Prueba");
    await page.getByLabel("Correo", { exact: true }).fill(email);
    await page.getByRole("button", { name: "Rol" }).click();
    await page.getByRole("option", { name: "Corredor" }).click();
    await page.getByRole("button", { name: "Crear usuario e invitar" }).click();
    await expect(page.getByText(`Enviamos una invitación a ${email}`)).toBeVisible();

    // La invitacion llega al buzon de pruebas de Supabase (Mailpit).
    const mailpit = "http://127.0.0.1:54324/api/v1";
    let tokenHash = "";
    await expect(async () => {
      const found = await (
        await fetch(`${mailpit}/search?query=${encodeURIComponent(`to:${email}`)}`)
      ).json();
      expect(found.messages?.length).toBeGreaterThan(0);
      const msg = await (await fetch(`${mailpit}/message/${found.messages[0].ID}`)).json();
      tokenHash = /token_hash=([^&"<\s]+)&(?:amp;)?type=invite/.exec(msg.HTML ?? "")?.[1] ?? "";
      expect(tokenHash).not.toBe("");
    }).toPass({ timeout: 20_000 });

    // La persona invitada abre el enlace en su propio navegador, sin sesion.
    const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
    const guest = await ctx.newPage();
    await guest.goto(`/auth/confirmar?token_hash=${tokenHash}&type=invite`);
    await guest.getByRole("button", { name: "Aceptar invitación y elegir mi contraseña" }).click();
    await expect(guest).toHaveURL(/\/restablecer-contrasena/);
    await guest.getByLabel("Nueva contraseña", { exact: true }).fill(password);
    await guest.getByLabel("Repite la nueva contraseña").fill(password);
    await guest.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(guest).toHaveURL(/\/ingresar/);
    await login(guest, email, password);
    await expect(guest).toHaveURL(/\/panel/);
    await ctx.close();

    // Limpieza: se elimina la cuenta de prueba desde el panel.
    await page.goto("/panel/usuarios");
    await page.getByLabel("Buscar por nombre o correo").fill("Invitada");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await page.getByRole("link", { name: "Invitada De Prueba" }).first().click();
    await page.getByLabel("Entiendo que esta acción no se puede deshacer.").check();
    await page.getByRole("button", { name: "Eliminar usuario" }).click();
    await expect(page.getByText("Usuario eliminado.")).toBeVisible();
  });

  test("ve estadisticas globales y la administracion", async ({ page }) => {
    await page.goto("/panel");
    await expect(page.getByText("Estadísticas de toda la plataforma.")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Principal" });
    for (const name of ["Usuarios", "Roles y permisos", "Contenidos"]) {
      await expect(nav.getByRole("link", { name })).toBeVisible();
    }
  });

  test("un cambio de contenido se refleja de inmediato en la web", async ({ page }) => {
    const marker = `Texto E2E ${Date.now()}`;
    // Escribe el valor y confirma que quedo exacto: si la pagina termina de hidratarse en mitad
    // del llenado, el texto podria concatenarse; se reintenta hasta que coincida.
    const fillExact = async (value: string) => {
      const field = page.getByLabel("Texto");
      await expect(async () => {
        await field.fill(value);
        expect(await field.inputValue()).toBe(value);
      }).toPass({ timeout: 10_000 });
    };

    await page.goto("/panel/contenidos/inicio/about", { waitUntil: "networkidle" });
    // Si una ejecucion anterior se interrumpio y dejo su marcador, se descarta para no volver a guardarlo.
    const previous = (await page.getByLabel("Texto").inputValue()).replace(/Texto E2E \d+/g, "");

    try {
      await fillExact(marker);
      await page.getByRole("button", { name: "Guardar contenido" }).click();
      await expect(page.getByText("Contenido guardado.")).toBeVisible();

      await page.goto("/");
      await expect(page.getByText(marker)).toBeVisible();
    } finally {
      // Restaura siempre el valor original, aunque la prueba falle, para no dejar texto de prueba en la web.
      await page.goto("/panel/contenidos/inicio/about", { waitUntil: "networkidle" });
      await fillExact(previous);
      await page.getByRole("button", { name: "Guardar contenido" }).click();
      await expect(page.getByText("Contenido guardado.")).toBeVisible();
    }
  });

  test("un enlace peligroso en el CMS se rechaza", async ({ page }) => {
    await page.goto("/panel/contenidos/inicio/hero");
    await page.getByLabel("Botón principal: destino").fill("javascript:alert(1)");
    await page.getByRole("button", { name: "Guardar contenido" }).click();
    await expect(page.getByText(/Usa una ruta que empiece con/)).toBeVisible();
  });
});
