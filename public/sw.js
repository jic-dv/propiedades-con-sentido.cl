// Service worker minimo: permite instalar el panel como app. No guarda nada en cache a proposito: el panel
// muestra datos de clientes y siempre deben venir frescos del servidor.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
