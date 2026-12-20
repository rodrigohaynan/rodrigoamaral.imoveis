// Avisos no celular: recebe o chamado do robô e abre a conversa do cliente.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let a = {};
  try {
    a = e.data.json();
  } catch {}
  e.waitUntil(
    self.registration.showNotification(a.titulo || "CRM Rodrigo Amaral", {
      body: a.texto || "",
      icon: "assets/icone-192.png",
      tag: a.cliente || "crm",
      renotify: true,
      data: { cliente: a.cliente || "" },
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const id = e.notification.data.cliente;
  e.waitUntil(
    (async () => {
      const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const janela = abertas.find((j) => new URL(j.url).pathname.startsWith("/painel"));
      if (!janela) return self.clients.openWindow(id ? "/painel?cliente=" + encodeURIComponent(id) : "/painel");
      janela.postMessage({ cliente: id });
      return janela.focus();
    })(),
  );
});
