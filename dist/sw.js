// Avisos no celular: recebe o chamado do robô e abre a conversa do cliente.
// O número no ícone é o de avisos não lidos: no Android o sistema conta sozinho os que
// estão na barra; no computador e no iPhone, o app informa o total.
const contar = async () => {
  const n = (await self.registration.getNotifications()).length;
  await (n ? self.navigator.setAppBadge?.(n) : self.navigator.clearAppBadge?.());
};
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let a = {};
  try {
    a = e.data.json();
  } catch {}
  e.waitUntil(
    self.registration
      .showNotification(a.titulo || "CRM Rodrigo Amaral", {
      body: a.texto || "",
      icon: "assets/icone-192.png",
      // Um aviso por cliente; os demais não substituem uns aos outros
      tag: a.cliente || "crm-" + Date.now(),
      renotify: true,
      data: { cliente: a.cliente || "" },
    })
      .then(contar)
      .catch(() => {}),
  );
});
self.addEventListener("notificationclose", (e) => e.waitUntil(contar().catch(() => {})));
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const id = e.notification.data.cliente;
  e.waitUntil(
    (async () => {
      await contar().catch(() => {});
      const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const janela = abertas.find((j) => new URL(j.url).pathname.startsWith("/painel"));
      if (!janela) return self.clients.openWindow(id ? "/painel?cliente=" + encodeURIComponent(id) : "/painel");
      janela.postMessage({ cliente: id });
      return janela.focus();
    })(),
  );
});
