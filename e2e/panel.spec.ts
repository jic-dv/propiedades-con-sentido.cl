import { expect, test } from "@playwright/test";
import { login, makePng, waitForCaptcha } from "./helpers";
import { SEED_PROPERTY_SLUG, USERS } from "./users";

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

test.describe("ejecutivo", () => {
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

  test("ve sus mensajes en el resumen y en su modulo, sin filtro por ejecutivo", async ({
    page,
  }) => {
    await page.goto("/panel");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link", { name: /^Solicitudes de contacto/ })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Mensajes", exact: true })).toHaveCount(0);
    // En el resumen, Mensajes es la segunda pestana y trae un boton para volver a pedirlos.
    const tabs = page.getByRole("navigation", { name: "Secciones del resumen" });
    await expect(tabs.getByRole("link").nth(1)).toHaveText(/^Solicitudes de contacto/);
    await tabs.getByRole("link", { name: /^Solicitudes de contacto/ }).click();
    await expect(page.getByRole("heading", { name: /^Solicitudes de contacto/ })).toBeVisible();
    await page.getByRole("button", { name: "Actualizar" }).click();
    await expect(page.getByRole("button", { name: "Actualizar" })).toBeEnabled();

    await nav.getByRole("link", { name: /^Solicitudes de contacto/ }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicitudes de contacto" }),
    ).toBeVisible();
    await expect(page.getByLabel("Ejecutivo", { exact: true })).toHaveCount(0);
    // El ejecutivo no ve la pestana del formulario del inicio (es de la administracion).
    await expect(page.getByRole("navigation", { name: "Tipos de solicitud" })).toHaveCount(0);
    // Cada mensaje trae sus acciones de respuesta.
    await expect(page.getByRole("link", { name: "Responder por WhatsApp" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Responder por correo" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Copiar correo" }).first()).toBeVisible();
  });

  test("marcar los mensajes como leidos apaga el aviso hasta que llegue uno nuevo", async ({
    page,
  }) => {
    await page.goto("/panel/solicitudes-contacto");
    const nav = page.getByRole("navigation", { name: "Principal" });
    const markAll = page.getByRole("button", { name: /Marcar todos como leídos/ });
    // La lista llega en streaming: se espera a que haya mensajes antes de decidir si hay algo por marcar.
    await expect(
      page.getByRole("button", { name: /^Más opciones del mensaje/ }).first(),
    ).toBeVisible();
    if (await markAll.isVisible()) {
      await markAll.click();
      await expect(page.getByText(/mensajes? marcados? como leídos?/).first()).toBeVisible();
    }
    await expect(markAll).toHaveCount(0);
    await expect(nav.getByText(/mensajes? nuevos?/)).toHaveCount(0);
    // Desde el menu de tres puntos, un mensaje leido se puede volver a dejar sin leer y se enciende el aviso otra vez.
    await page
      .getByRole("button", { name: /^Más opciones del mensaje/ })
      .first()
      .click();
    await expect(page.getByRole("menuitem", { name: "Ver cliente" })).toBeVisible();
    const unread = page.getByRole("menuitem", { name: "Marcar como no leído" });
    if (await unread.isVisible()) {
      await unread.click();
      await expect(markAll).toBeVisible();
      await markAll.click();
      await expect(markAll).toHaveCount(0);
    }
  });

  test("avatar: formatos validos, limite de tamano, cambio y eliminacion", async ({ page }) => {
    await page.goto("/panel/perfil");
    const picker = page.getByLabel("Elegir foto de perfil");
    // Aviso sutil con formatos y tamano maximo.
    await expect(page.getByText(/PNG, JPG, JPEG, WEBP o AVIF.*2 MB/)).toBeVisible();

    // Formatos no permitidos o archivos falsos se rechazan antes de subir nada.
    await picker.setInputFiles({
      name: "animada.gif",
      mimeType: "image/gif",
      buffer: Buffer.from("GIF89a...."),
    });
    await expect(
      page.locator("p[role=alert]").filter({ hasText: "Formato no admitido" }),
    ).toBeVisible();
    await picker.setInputFiles({
      name: "falsa.png",
      mimeType: "image/png",
      buffer: Buffer.from("esto no es una imagen"),
    });
    await expect(
      page.locator("p[role=alert]").filter({ hasText: "no es una imagen" }),
    ).toBeVisible();
    await picker.setInputFiles({
      name: "vector.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from("<svg/>"),
    });
    await expect(
      page.locator("p[role=alert]").filter({ hasText: "Formato no admitido" }),
    ).toBeVisible();
    const big = Buffer.concat([makePng(), Buffer.alloc(2 * 1024 * 1024 + 10)]);
    await picker.setInputFiles({ name: "enorme.png", mimeType: "image/png", buffer: big });
    await expect(
      page.locator("p[role=alert]").filter({ hasText: "supera los 2 MB" }),
    ).toBeVisible();

    // Una imagen valida se guarda y reemplaza las iniciales.
    await picker.setInputFiles({
      name: "yo.png",
      mimeType: "image/png",
      buffer: makePng(300, 200),
    });
    // Antes de guardar se ajusta el encuadre en una vista previa.
    const crop = page.getByRole("dialog", { name: "Ajusta tu foto" });
    await expect(crop).toBeVisible();
    await crop.getByRole("slider", { name: "Zoom" }).fill("2");
    await crop.getByRole("button", { name: "Guardar foto" }).click();
    await expect(page.getByText("Foto de perfil actualizada.").first()).toBeVisible();
    await expect(page.locator('main img[src*="/avatars/"]')).toBeVisible();
    await expect(page.locator('header img[src*="/avatars/"]:visible').first()).toBeVisible();
    const first = await page.locator('main img[src*="/avatars/"]').getAttribute("src");

    // Cambiarla deja una URL nueva (sin cache vieja).
    await picker.setInputFiles({
      name: "otra.png",
      mimeType: "image/png",
      buffer: makePng(80, 80, [233, 80, 0]),
    });
    await page
      .getByRole("dialog", { name: "Ajusta tu foto" })
      .getByRole("button", { name: "Guardar foto" })
      .click();
    await expect(page.locator(`main img[src*="/avatars/"]:not([src="${first}"])`)).toBeVisible();

    // Quitarla vuelve a las iniciales.
    await page.getByRole("button", { name: "Quitar foto" }).click();
    await expect(page.getByText("Foto de perfil eliminada.").first()).toBeVisible();
    await expect(page.locator('img[src*="/avatars/"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Subir foto" })).toBeVisible();
  });

  test("el perfil se abre desde la barra superior y actualiza el telefono", async ({ page }) => {
    await page.goto("/panel");
    await page.getByRole("button", { name: /Menú de perfil/ }).click();
    await page.getByRole("menuitem", { name: "Mi perfil" }).click();
    await expect(page).toHaveURL(/\/panel\/perfil$/);
    await expect(page.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeVisible();
    const phone = page.getByLabel("Teléfono", { exact: true });
    const before = await phone.inputValue();
    await phone.fill("9 1234 5678");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Perfil actualizado.").first()).toBeVisible();
    // Se restaura el valor original para no alterar los datos de prueba.
    await phone.fill(before.replace(/^\+56\s?/, ""));
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Perfil actualizado.").first()).toBeVisible();
  });

  test("cambiar la contraseña exige la actual correcta", async ({ page }) => {
    await page.goto("/panel/perfil");
    await page.getByLabel("Contraseña actual").fill("no-es-mi-clave-123");
    await page.getByLabel("Nueva contraseña", { exact: true }).fill("una-frase-larga-y-segura-2");
    await page.getByLabel("Repite la nueva contraseña").fill("una-frase-larga-y-segura-2");
    await page.getByRole("button", { name: "Cambiar contraseña" }).click();
    await expect(page.getByText("La contraseña actual no es correcta")).toBeVisible();
  });

  test("el menu lateral se contrae a iconos y recuerda la preferencia", async ({ page }) => {
    await page.goto("/panel");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByText("Propiedades", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Contraer menú" }).click();
    // Contraido solo quedan iconos; cada enlace conserva su nombre accesible.
    await expect(page.locator("aside[data-collapsed=true]")).toBeVisible();
    await expect(nav.getByRole("link", { name: "Propiedades" })).toBeVisible();
    await page.reload();
    await expect(page.locator("aside[data-collapsed=true]")).toBeVisible();
    await page.getByRole("button", { name: "Expandir menú" }).click();
    await expect(page.locator("aside[data-collapsed=false]")).toBeVisible();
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

    // Paso 1: el estado se elige al inicio; el arriendo con administracion pide su porcentaje
    await expect(page.getByRole("heading", { name: "Estado de la propiedad" })).toBeVisible();
    await page.getByRole("button", { name: "Tipo de operación" }).click();
    await page.getByRole("option", { name: "Arriendo con administración" }).click();
    const fee = page.getByLabel("Porcentaje de administración");
    await fee.fill("8,5x");
    await expect(fee).toHaveValue("8,5");
    // Al cambiar de operacion se vacia el porcentaje y al volver queda en blanco.
    await page.getByRole("button", { name: "Tipo de operación" }).click();
    await page.getByRole("option", { name: "Venta" }).click();
    await expect(page.getByLabel("Porcentaje de administración")).toHaveCount(0);
    await page.getByRole("button", { name: "Tipo de operación" }).click();
    await page.getByRole("option", { name: "Arriendo con administración" }).click();
    await expect(fee).toHaveValue("");
    await page.getByRole("button", { name: "Tipo de operación" }).click();
    await page.getByRole("option", { name: "Venta" }).click();
    const exclusive = page.getByRole("switch", { name: /Con exclusividad/ });
    await exclusive.click();
    await expect(exclusive).toHaveAttribute("aria-checked", "true");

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
    await page
      .getByRole("dialog", { name: "Eliminar propiedad" })
      .getByRole("button", { name: "Sí, eliminar" })
      .click();
    await expect(page).toHaveURL(/\/panel\/propiedades$/);
    await page.goto(`/panel/propiedades?q=${encodeURIComponent(title)}`);
    await expect(page.getByText("No hay propiedades con estos filtros.")).toBeVisible();
  });
});

test.describe("superadmin", () => {
  test.use({ storageState: USERS.admin.state });

  test("el estado de una propiedad se refleja en la web: solo Activa se muestra", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const TITLE = "Casa de demostración en Providencia";
    let current = "Activa";
    const setStatus = async (label: string) => {
      await page.goto("/panel/propiedades");
      await page.getByRole("button", { name: new RegExp(`Cambiar estado de ${TITLE}`) }).click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: new RegExp(`^${label}`) })
        .click();
      await expect(page.getByText(`Estado: ${label}.`).first()).toBeVisible();
      current = label;
    };
    const onWeb = async () => {
      await page.goto("/");
      const visibleOnHome = await page
        .locator("#propiedades")
        .getByRole("link", { name: /Casa de demostración en Providencia/ })
        .count();
      await page.goto(`/propiedades/${SEED_PROPERTY_SLUG}`);
      // La pagina llega en streaming: se espera al titulo o al aviso antes de decidir.
      await expect(
        page
          .getByRole("heading", { level: 1 })
          .or(page.getByText(/no encontrada|no existe/i))
          .first(),
      ).toBeVisible();
      const detail = await page.getByText(/no encontrada|no existe/i).count();
      const sitemap = await (await page.request.get("/sitemap.xml")).text();
      return {
        home: visibleOnHome > 0,
        detail: detail === 0,
        sitemap: sitemap.includes(SEED_PROPERTY_SLUG),
      };
    };
    try {
      for (const hidden of ["Pausada", "Vendida", "Arrendada", "Archivada", "Borrador"]) {
        await setStatus(hidden);
        // La ficha es estatica: la primera respuesta despues del cambio puede salir aun con la version anterior
        // (mientras se regenera); las siguientes ya reflejan el estado. Por eso se reintenta unos segundos.
        await expect
          .poll(onWeb, { message: `en estado ${hidden} no debe verse en la web`, timeout: 15_000 })
          .toEqual({ home: false, detail: false, sitemap: false });
      }
      await setStatus("Activa");
      await expect
        .poll(onWeb, { message: "al volver a Activa se muestra de nuevo", timeout: 15_000 })
        .toEqual({ home: true, detail: true, sitemap: true });
    } finally {
      if (current !== "Activa") await setStatus("Activa");
    }
  });

  test("solicitudes de contacto: pestanas y filtro por fecha", async ({ page }) => {
    await page.goto("/panel/solicitudes-contacto");
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicitudes de contacto" }),
    ).toBeVisible();
    const tabs = page.getByRole("navigation", { name: "Tipos de solicitud" });
    await expect(tabs.getByRole("link", { name: "Formulario de contacto" })).toBeVisible();
    await tabs.getByRole("link", { name: "Mensajes de propiedades" }).click();
    await expect(page).toHaveURL(/tab=propiedades/);
    const fechas = page.getByRole("navigation", { name: "Filtrar por fecha" });
    await fechas.getByRole("link", { name: "Este mes" }).click();
    await expect(page).toHaveURL(/rango=mes/);
    await fechas.getByRole("link", { name: "Esta semana" }).click();
    await expect(page).toHaveURL(/rango=semana/);
  });

  test("ve todos los mensajes y puede filtrarlos por ejecutivo", async ({ page }) => {
    await page.goto("/panel/solicitudes");
    await expect(page).toHaveURL(/\/panel\/solicitudes-contacto\?tab=propiedades$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicitudes de contacto" }),
    ).toBeVisible();
    await expect(page.getByLabel("Ejecutivo", { exact: true })).toBeVisible();
  });

  test("crea un usuario con teléfono y contraseña propia, y este ingresa", async ({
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
    await page.getByLabel("Teléfono de contacto").fill("9 8765 4321");
    // Foto opcional al crear la cuenta; se ve en la lista de usuarios.
    await page
      .getByLabel("Elegir foto de perfil")
      .setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: makePng() });
    await page
      .getByRole("dialog", { name: "Ajusta tu foto" })
      .getByRole("button", { name: "Guardar foto" })
      .click();
    await expect(page.locator("form img").first()).toBeVisible();
    await page.getByRole("button", { name: "Rol" }).click();
    await page.getByRole("option", { name: "Ejecutivo", exact: true }).click();
    await page.getByRole("button", { name: "Escribirla" }).click();
    await page.getByLabel("Contraseña del usuario").fill(password);
    await page.getByRole("button", { name: "Crear usuario", exact: true }).click();
    await expect(page.getByText(/Cuenta creada para/)).toBeVisible();
    await page.goto("/panel/usuarios?q=Invitada");
    await expect(page.locator('main img[src*="/avatars/"]').first()).toBeVisible();

    // Sin invitacion por correo: la persona entra directo con la contrasena definida.
    const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
    const guest = await ctx.newPage();
    await guest.goto("/ingresar");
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

  test("el equipo se administra desde el panel y se publica solo con datos profesionales", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.goto("/panel/equipo");
    const openTeamList = async () => {
      await page.goto("/panel/equipo");
      // La lista llega en streaming: se espera a que muestre la tabla o el aviso de vacio antes de contar.
      await expect(
        page.getByRole("table").or(page.getByText(/Aún no hay ejecutivos/)),
      ).toBeVisible();
    };
    const removeIfListed = async () => {
      await openTeamList();
      const row = page.getByRole("link", { name: "Carlos Ejecutivo", exact: true });
      if (await row.count()) {
        await row.click();
        await page.getByRole("button", { name: "Retirar del equipo" }).click();
        await expect(page.getByText("Ejecutivo retirado del equipo.")).toBeVisible();
      }
    };
    await removeIfListed();
    try {
      // El equipo local puede tener otros miembros: solo se exige que Carlos aun no se publique.
      await page.goto("/");
      await expect(
        page.locator("#equipo").getByRole("article", { name: "Carlos Ejecutivo" }),
      ).toHaveCount(0);

      // Alta: las comunas se validan contra el catalogo de Chile.
      await page.goto("/panel/equipo/nuevo");
      await page.getByRole("button", { name: "Persona" }).click();
      await page.getByRole("option", { name: /Carlos Ejecutivo/ }).click();
      // El cargo es texto libre: sin cargo no se puede guardar.
      await expect(page.getByLabel("Cargo")).toHaveAttribute(
        "placeholder",
        "Ej: Agente Inmobiliario PCS",
      );
      await page.getByLabel("Comunas donde trabaja").fill("Providencia, Narnia");
      await page.getByLabel("Correo institucional").fill("carlos@propiedadesconsentido.cl");
      await page.getByRole("button", { name: "Agregar al equipo" }).click();
      await expect(page.getByText("Escribe el cargo")).toBeVisible();
      await page.getByLabel("Cargo").fill("Agente Inmobiliario PCS");
      await page.getByRole("button", { name: "Agregar al equipo" }).click();
      await expect(page.getByText("No reconocemos: Narnia")).toBeVisible();
      await page.getByLabel("Comunas donde trabaja").fill("providencia, Las Condes");
      await page.getByLabel("Código de identificación").fill("pcs-e2e1");
      await page.getByRole("button", { name: "Agregar al equipo" }).click();
      await expect(page).toHaveURL(/\/panel\/equipo/);
      await expect(page.getByText("Ejecutivo agregado al equipo.")).toBeVisible();
      await expect(page.getByText("PCS-E2E1")).toBeVisible();

      // En la web: foto/iniciales, cargo, badge, comunas y correo institucional. Nada personal ni el codigo.
      await page.goto("/");
      const card = page.locator("#equipo").getByRole("article", { name: "Carlos Ejecutivo" });
      await expect(
        page.locator("#equipo").getByRole("heading", { name: "Nuestro equipo" }),
      ).toBeVisible();
      await expect(card.getByText("Verificado por PCS")).toBeVisible();
      await expect(card.getByText("Agente Inmobiliario PCS")).toBeVisible();
      await expect(card.getByText("Providencia, Las Condes")).toBeVisible();
      // El codigo es interno: se ve en el CRM, nunca en la web.
      await expect(card).not.toContainText("PCS-E2E1");
      await expect(
        card.getByRole("link", { name: "carlos@propiedadesconsentido.cl" }),
      ).toBeVisible();
      await expect(card).not.toContainText("corredor@example.com");
      await expect(card).not.toContainText("+56");

      // Escribirle por la plataforma: el mensaje llega a su bandeja.
      await card.getByRole("button", { name: /Escribirle/ }).click();
      const dialog = page.getByRole("dialog", { name: /Escríbele a Carlos Ejecutivo/ });
      const form = dialog.locator("form");
      await form.getByLabel("Nombre").fill("Persona del equipo");
      await form.getByLabel("Correo").fill(`equipo+${Date.now()}@example.com`);
      await form.getByLabel("Mensaje").fill("Quiero conversar sobre vender mi casa.");
      await form.getByRole("checkbox").check();
      await waitForCaptcha(page, "[role=dialog] form");
      await form.getByRole("button", { name: "Enviar mensaje" }).click();
      await expect(dialog.getByRole("status")).toContainText("Gracias");

      // Retirarlo lo saca de la web.
      await removeIfListed();
      await openTeamList();
      await expect(page.getByRole("link", { name: "Carlos Ejecutivo", exact: true })).toHaveCount(
        0,
      );
      await page.goto("/");
      await expect(
        page.locator("#equipo").getByRole("article", { name: "Carlos Ejecutivo" }),
      ).toHaveCount(0);
    } finally {
      await removeIfListed();
    }
  });

  test("ve estadisticas globales y la administracion", async ({ page }) => {
    await page.goto("/panel");
    await expect(page.getByText("Resumen de toda la plataforma.")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Principal" });
    await nav.getByRole("button", { name: "Administración" }).click();
    await nav.getByRole("button", { name: "Sitio web" }).click();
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
