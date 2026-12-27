import {
  $,
  esc,
  money,
  uid,
  today,
  stamp,
  initials,
  channels,
  stages,
  intents,
  state,
  save,
  storageError,
  lead,
  prop,
  norm,
  safeURL,
  sourceById,
  sourceLink,
  leadChannels,
  memory,
  isCurrent,
  displayDate,
  datePlus,
  nowDate,
  timeToMin,
  slotFree,
  findSlots,
  blockedDay,
  selectMatches,
  listingText,
  propertyLink,
  receive,
  followupQueue,
  googleLink,
  message,
  receiveNote,
  isPending,
  waLink,
  restoreDemo,
} from "./core.js";
import { icon } from "./icons.js";
import cloud, { phoneKey } from "./cloud.js";
import { extrairTexto } from "./extrair.js";
import * as anuncio from "./anuncio.js";
import * as ficha from "./ficha.js";
// false = demonstração no navegador; true = dados reais, com login
let real = false;
let page = "dashboard",
  selected = state.leads[0]?.id,
  filter = "all",
  query = "",
  mobileChat = false,
  propFilter = "all",
  searchProp = "",
  searchLead = "",
  simulate = false;
const currentTitle = () => nav.find((n) => n[0] === page)?.[2] || "CRM";
const button = (label, onclick, primary = false, ico = "") =>
  `<button type="button" class="btn ${primary ? "primary" : ""}" data-action="${esc(onclick)}">${ico ? icon(ico) : ""}${esc(label)}</button>`;
const channelDetails = {
  whatsapp: [
    "WhatsApp Cloud API",
    "Conectar número comercial e receber mensagens por webhook.",
    [
      "Conta empresarial Meta e conta WhatsApp Business",
      "Número comercial e ID do número",
      "Token seguro no servidor e webhook verificado",
      "Modelos aprovados para mensagens fora da janela de atendimento",
    ],
  ],
  instagram: [
    "Instagram Messaging API",
    "Centralizar mensagens diretas de uma conta profissional.",
    [
      "Conta profissional do Instagram",
      "Aplicativo Meta com permissões de mensagens",
      "Token no servidor e eventos de webhook",
    ],
  ],
  facebook: [
    "Messenger + Lead Ads",
    "Receber conversas da página e leads dos anúncios.",
    [
      "Página do Facebook",
      "Aplicativo Meta e permissões de mensagens/lead retrieval",
      "Webhook e associação à campanha",
    ],
  ],
  email: [
    "Gmail / Microsoft / IMAP",
    "Registrar mensagens de e-mail e permitir respostas centralizadas.",
    [
      "Conta comercial e autorização OAuth ou API do provedor",
      "Webhook/notificações e autorização de envio",
      "Configuração segura no servidor",
    ],
  ],
  site: [
    "Chat do site",
    "Conectar o site imobiliário à central de atendimento.",
    [
      "Widget de chat em um site autorizado",
      "Endpoint autenticado para registrar leads",
      "Aviso de privacidade e opção de atendimento humano",
    ],
  ],
};
channelDetails.ig_comment = [
  "Instagram comentários",
  "Receber comentários de publicações e responder pela API oficial quando permitido.",
  [
    "Conta profissional autorizada",
    "Permissões de comentários e webhooks",
    "Regras de resposta privada e consentimento",
  ],
];
channelDetails.fb_comment = [
  "Facebook comentários",
  "Receber comentários de páginas autorizadas.",
  ["Página profissional", "Permissões e webhooks Meta", "Revisão de respostas públicas e privadas"],
];
channelDetails.meta_ads = [
  "Meta Lead Ads",
  "Registrar interessados vindos de formulários e campanhas.",
  ["Conta de anúncios autorizada", "Permissão leads_retrieval", "Webhook e atribuição de origem"],
];
channelDetails.calendar = [
  "Google Agenda",
  "Consultar horários livres e sincronizar visitas.",
  [
    "Autorização OAuth do Google Agenda",
    "Consulta de disponibilidade free/busy e criação de eventos",
    "Evitar conflitos, duplicação e envio sem confirmação",
  ],
];
function options(values, value) {
  return values
    .map((v) => `<option value="${esc(v)}" ${v === value ? "selected" : ""}>${esc(v)}</option>`)
    .join("");
}
const field = (label, name, value = "", type = "text", extra = "", full = false) =>
  `<div class="field ${full ? "full" : ""}"><label for="f-${name}">${esc(label)}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;
const selectField = (label, name, vs, val, full = false) =>
  `<div class="field ${full ? "full" : ""}"><label for="f-${name}">${esc(label)}</label><select id="f-${name}" name="${name}">${options(vs, val)}</select></div>`;
const form = (fields, submit = "Salvar", remove = "") =>
  `<form><div class="form-grid">${fields}</div><div class="formactions">${remove ? button("Excluir", remove).replace('class="btn ', 'class="btn danger ') : ""}${button("Cancelar", "closeModal")}<button class="btn primary" type="submit">${esc(submit)}</button></div></form>`;
function editSource(id) {
  let s = sourceById(id) || {
    name: "",
    url: "",
    kind: "Portal imobiliário",
    region: "",
    notes: "",
    enabled: true,
  };
  modal(
    id ? "Editar fonte" : "Adicionar fonte",
    form(
      field("Nome da fonte", "name", s.name, "text", "required", true) +
        field("Link da fonte", "url", s.url, "url", "required", true) +
        selectField(
          "Tipo",
          "kind",
          [
            "Portal imobiliário",
            "Site parceiro",
            "Instagram profissional",
            "Imobiliária parceira",
            "Outra",
          ],
          s.kind,
        ) +
        field("Região", "region", s.region) +
        selectField("Status", "enabled", ["Ativa", "Pausada"], s.enabled ? "Ativa" : "Pausada") +
        field("Observações", "notes", s.notes, "text", "", true),
      "Salvar",
      id ? "askRemove:source:" + id : "",
    ),
    (f) => {
      let url = safeURL(f.url);
      if (!url || !f.name.trim()) {
        toast("Informe nome e URL HTTP/HTTPS válidos.");
        return;
      }
      if (state.sources.some((x) => x.id !== id && x.url === url)) {
        toast("Essa fonte já foi cadastrada.");
        return;
      }
      let row = { ...f, name: f.name.trim(), url, enabled: f.enabled === "Ativa" };
      if (id) Object.assign(s, row);
      else state.sources.push({ id: uid(), ...row });
      save();
      closeModal();
      render();
      toast("Fonte salva. Sincronização ainda pendente.");
    },
  );
}
// draft: dados lidos de um anúncio, para revisar antes de salvar
function editProperty(id, sourceId = "", draft = null) {
  let p = prop(id) || {
    title: "",
    type: "Casa",
    intent: "Comprar",
    price: 0,
    city: "",
    neighborhood: "",
    beds: 0,
    baths: 0,
    area: 0,
    status: "A confirmar",
    url: "",
    sourceId,
    checkedAt: "",
    notes: "",
    photos: [],
    ...draft,
  };
  const picker = real ? photoPicker(p.photos || [], draft?.files) : null;
  // Imóvel antigo ou importado: a ficha já vem com o que a descrição diz
  const lido = ficha.sugerir(p),
    c = ficha.camposDaFicha({ p: lido ? { ...p, details: lido } : p, esc, field }),
    parte = (nome, corpo, aberta = false, dica = "") =>
      `<details class="full part" ${aberta ? "open" : ""}><summary>${nome}</summary><div class="form-grid">${dica ? `<p class="sub full">${dica}</p>` : ""}${corpo}</div></details>`;
  modal(
    id ? "Editar imóvel" : draft ? "Revisar imóvel importado" : "Cadastrar imóvel",
    form(
      (draft?.hint ? `<div class="full">${hint(draft.hint)}</div>` : "") +
        (id && lido ? `<div class="full">${hint("Marquei nas seções abaixo o que encontrei na descrição. Confira e salve.")}</div>` : "") +
        field("Título do imóvel", "title", p.title, "text", "required maxlength=120", true) +
        (real
          ? field("Código (usado no WhatsApp)", "code", p.code || cloud.nextCode(), "text", "required maxlength=20") +
            field("Preço anunciado (R$)", "price", p.price, "number", "min=0 step=1") +
            '<div class="full" id="photoBox"></div>'
          : field("Preço anunciado (R$)", "price", p.price, "number", "min=0 step=1")) +
        selectField("Tipo", "type", ["Casa", "Apartamento", "Sobrado", "Terreno", "Comercial", "Kitnet", "Rural"], p.type) +
        selectField("Modalidade", "intent", ["Comprar", "Locação anual", "Temporada"], p.intent) +
        selectField("Disponibilidade", "status", ["A confirmar", "Disponível", "Reservado", "Indisponível"], p.status) +
        field("Última conferência", "checkedAt", p.checkedAt, "date") +
        parte("Endereço e mapa", c.local, true) +
        parte(
          "Cômodos e medidas",
          field("Quartos", "beds", p.beds, "number", "min=0 max=30") +
            field("Banheiros", "baths", p.baths, "number", "min=0 max=30") +
            field("Área construída (m²)", "area", p.area, "number", "min=0 step=any") +
            c.medidas,
          true,
        ) +
        parte("Características", c.caracteristicas) +
        parte("Custos e condições", c.valores) +
        parte("Documentação e ocupação", c.documentos, false, "O robô usa estas respostas. No site, não aparecem.") +
        parte("Só para você", c.privado, false, "Não vai para o site nem para o cliente.") +
        `<div class="field full"><label for="f-notes">Descrição para o cliente</label><textarea id="f-notes" name="notes" rows="${p.notes ? 7 : 3}" maxlength="2000">${esc(p.notes)}</textarea>${real ? '<small class="sub">O robô envia este texto ao cliente. Não coloque recado particular aqui.</small>' : ""}</div>` +
        parte(
          "Origem do anúncio",
          `<div class="field full"><label for="f-sourceId">Origem do imóvel</label><select id="f-sourceId" name="sourceId"><option value="">${real ? "Captação própria" : "Cadastro próprio / demonstrativo"}</option>${state.sources.map((s) => `<option value="${esc(s.id)}" ${s.id === p.sourceId ? "selected" : ""}>${esc(s.name)}</option>`).join("")}${draft?.newSource ? `<option value="new" selected>${esc(draft.newSource)}</option>` : ""}</select></div>` +
            field("Link de origem (só para você, não vai para o cliente)", "url", p.url, "url", "", true),
          !!draft,
        ),
      "Salvar",
      id ? "askRemove:property:" + id : "",
    ),
    async (f) => {
      let url = f.url ? safeURL(f.url) : "";
      if (f.url && !url) {
        toast("O link deve ser HTTP ou HTTPS.");
        return;
      }
      if (!f.city.trim()) {
        const el = $("#f-city");
        el.closest("details").open = true;
        el.focus();
        return toast("Informe uma cidade.");
      }
      f.city = f.city.trim();
      if (f.sourceId && !url) {
        toast("Informe o link específico do anúncio externo.");
        return;
      }
      if (url && state.properties.some((x) => x.id !== id && x.url === url)) {
        toast("Este anúncio já está vinculado ao catálogo.");
        return;
      }
      let row = {
        ...Object.fromEntries(Object.entries(f).filter(([k]) => !/^(d_|x_|feat:|lat$|lng$|geo$|moreFeatures$|showAddress$)/.test(k))),
        url,
        title: f.title.trim(),
        address: (f.address || "").trim(),
        neighborhood: f.neighborhood.trim(),
        ...ficha.lerFicha(f),
        price: +f.price,
        beds: +f.beds,
        baths: +f.baths,
        area: +f.area,
        demo: p.demo ?? false,
      };
      let missing = 0;
      if (real) {
        row.code = f.code.trim();
        if (!row.code) return toast("Informe o código.");
        if (state.properties.some((x) => x.id !== id && norm(x.code) === norm(row.code)))
          return toast("Já existe um imóvel com esse código.");
        const { photos, lost } = await picker.save();
        row.photos = photos;
        missing = lost;
      }
      if (row.sourceId === "new") {
        const source = {
          id: uid(),
          name: draft.newSource,
          url: new URL(url).origin + "/",
          kind: "Portal imobiliário",
          region: "",
          notes: "Criada ao importar um anúncio.",
          enabled: true,
        };
        state.sources.push(source);
        row.sourceId = source.id;
      }
      if (!row.title) {
        toast("Informe o título.");
        return;
      }
      if (row.sourceId && row.status === "Disponível" && !row.checkedAt) row.status = "A confirmar";
      if (id) {
        if (p.price !== row.price)
          p.priceHistory = [
            ...(p.priceHistory || []),
            { old: p.price, new: row.price, at: new Date().toISOString() },
          ];
        Object.assign(p, row);
      } else state.properties.unshift({ id: uid(), priceHistory: [], ...row });
      save();
      if (id) {
        closeModal();
        render();
      } else go("properties");
      toast(
        missing
          ? `Imóvel salvo, mas ${missing === 1 ? "1 foto não pôde ser copiada" : missing + " fotos não puderam ser copiadas"}.`
          : "Imóvel salvo no catálogo.",
      );
    },
  );
  picker?.mount($("#photoBox"));
  ficha.ligarMapa($("#modal form"), esc);
}
// Fotos do imóvel: a primeira marcada é a capa. Links de anúncios são copiados ao salvar.
function photoPicker(urls, files = []) {
  const item = (x) => ({ ...x, on: true });
  const items = urls.map((src) => item({ src }));
  const addFiles = (list) =>
    [...list].forEach((file) => items.push(item({ file, src: URL.createObjectURL(file) })));
  addFiles(files);
  items.forEach((x, i) => (x.on = i < 20));
  let box;
  const draw = () => {
    const on = items.filter((x) => x.on);
    box.innerHTML = `<div class="photohead"><span>Fotos${items.length ? ` · ${on.length} de ${items.length} marcadas` : ""}</span><label class="btn">${icon("plus")}Adicionar<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label></div>
    ${items.length ? `<div class="photogrid">${items.map((x, i) => `<figure class="${x.on ? "on" : ""}"><button type="button" data-photo="${i}" aria-pressed="${x.on}" aria-label="Foto ${i + 1}"><img src="${esc(x.src)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>${x.on ? (x === on[0] ? "<figcaption>Capa</figcaption>" : `<button type="button" class="cover" data-cover="${i}">Usar de capa</button>`) : ""}</figure>`).join("")}</div><small class="sub">Toque em uma foto para tirar ou incluir.</small>` : ""}`;
    box.querySelector("input").onchange = (e) => {
      addFiles(e.target.files);
      draw();
    };
    box.querySelectorAll("img").forEach(
      (img, i) =>
        (img.onerror = () => {
          items[i].on = false;
          img.closest("figure").classList.remove("on");
        }),
    );
  };
  return {
    mount(el) {
      box = el;
      draw();
      box.onclick = (e) => {
        const toggle = e.target.closest("[data-photo]"),
          cover = e.target.closest("[data-cover]");
        if (toggle) items[+toggle.dataset.photo].on = !items[+toggle.dataset.photo].on;
        else if (cover) items.unshift(...items.splice(+cover.dataset.cover, 1));
        else return;
        draw();
      };
    },
    async save() {
      const chosen = items.filter((x) => x.on),
        submit = $('#modal [type="submit"]'),
        label = submit?.textContent;
      let done = 0,
        next = 0;
      const pending = chosen.filter((x) => x.file || !cloud.ownPhoto(x.src));
      const worker = async () => {
        while (next < pending.length) {
          const x = pending[next++];
          try {
            x.src = x.file ? await cloud.uploadPhoto(x.file) : await cloud.copyPhoto(x.src);
            x.file = null;
          } catch {
            x.failed = true;
          }
          if (submit) submit.textContent = `Salvando fotos ${++done}/${pending.length}`;
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      if (submit) submit.textContent = label;
      return {
        photos: chosen.filter((x) => !x.failed).map((x) => x.src),
        lost: chosen.filter((x) => x.failed).length,
      };
    },
  };
}

// ---------------------------------------------------------------- importar anúncio
const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
const socialLink = (url) => /(^|\.)(instagram|facebook)\.com$/.test(hostOf(url));
// Tira os parâmetros de rastreio, para reconhecer o mesmo anúncio depois
function listingURL(raw) {
  const text = String(raw).match(/https?:\/\/\S+/)?.[0] || String(raw).trim(),
    url = safeURL(/^https?:/i.test(text) ? text : "https://" + text);
  if (!url) return "";
  const u = new URL(url);
  u.hash = "";
  for (const key of [...u.searchParams.keys()])
    if (/^(utm_|fbclid|gclid|igsh|igshid|mibextid)/i.test(key)) u.searchParams.delete(key);
  return u.href;
}
// Campo de imagens que mostra quantas foram escolhidas
const filePick = (id, label, note) =>
  `<div class="field full"><label for="${id}">${label}</label><input id="${id}" type="file" accept="image/jpeg,image/png,image/webp" multiple><small class="sub">${note}</small></div>`;
function importProperty(url = "", text = "", note = "") {
  const paste = !!note || socialLink(url);
  modal(
    "Importar imóvel",
    `<form>${real ? filePick("f-prints", "Print do anúncio ou da conversa", "Até 4 prints do mesmo imóvel. A IA lê o texto e preenche a ficha.") + '<p class="or">ou</p>' : ""}
    ${field("Link do anúncio", "url", url, "text", 'inputmode="url" autocomplete="off" placeholder="https://www.infoimoveis.com.br/imovel/..."', true)}
    <details ${paste ? "open" : ""}><summary>Colar o texto do anúncio (Instagram e sites bloqueados)</summary>
    <div class="info-box" id="pasteNote" ${paste ? "" : "hidden"}>${icon("info")}<span>${esc(note || "O Instagram não permite leitura automática. Cole a legenda e escolha as fotos do post na sua galeria.")}</span></div>
    <div class="field"><label for="f-text">Texto ou legenda</label><textarea id="f-text" name="text" rows="6" maxlength="6000" placeholder="Casa à venda no Tiradentes, 3 quartos, R$ 450 mil...">${esc(text)}</textarea></div></details>
    ${real ? filePick("f-files", "Fotos do imóvel (opcional)", "Escolha na galeria as fotos originais. As que aparecem no print não são usadas.") : ""}
    <p class="sub">Use anúncios seus ou de parceiros que autorizaram o uso das fotos.</p>
    <div class="formactions">${button("Cancelar", "closeModal")}<button type="submit" class="btn primary">Importar</button></div></form>`,
    async (f) => {
      const url = f.url.trim() ? listingURL(f.url) : "",
        files = $("#f-files")?.files || [],
        prints = $("#f-prints")?.files || [];
      if (f.url.trim() && !url) return toast("Esse link não é válido.");
      if (prints.length > 4) return toast("Escolha no máximo 4 prints.");
      if (!url && !f.text.trim() && !prints.length) return toast("Escolha um print, cole o link ou o texto do anúncio.");
      const known = url && state.properties.find((p) => safeURL(p.url) === url);
      if (known) {
        editProperty(known.id);
        return toast("Este anúncio já está no catálogo.");
      }
      let data = { ficha: null, fotos: [] };
      if (prints.length) {
        const submit = $('#modal [type="submit"]');
        submit.textContent = "Lendo o print...";
        try {
          data.ficha = await cloud.readPrints(prints, f.text);
        } catch (e) {
          submit.textContent = "Importar";
          throw e;
        }
        if (!$("#f-prints")) return; // a pessoa fechou a janela durante a leitura
        const p = data.ficha,
          missing = [
            ["price", "preço"],
            ["neighborhood", "bairro"],
            ...(p.type === "Terreno" ? [] : [["beds", "quartos"], ["baths", "banheiros"]]),
            ["area", "área"],
          ].filter(([k]) => !p[k]);
        const city = !p.city && state.properties.find((x) => x.city)?.city;
        if (city) p.city = city;
        p.hint = `Lido do print. Confira antes de salvar.${missing.length ? ` Não estava escrito: ${missing.map(([, t]) => t).join(", ")}.` : ""}${city ? ` A cidade também não estava; sugeri ${city}.` : ""}`;
      } else if (f.text.trim()) data.ficha = extrairTexto(f.text);
      else if (socialLink(url)) return importProperty(url, "", "O Instagram não permite leitura automática. Cole a legenda e escolha as fotos do post na sua galeria.");
      else if (!real) return toast("A leitura de links funciona no CRM com login. Aqui, cole o texto do anúncio.");
      else {
        const submit = $('#modal [type="submit"]');
        submit.textContent = "Lendo o anúncio...";
        try {
          data = await cloud.readListing(url);
        } catch (e) {
          if (["bloqueado", "rede_social", "vazio"].includes(e.code)) return importProperty(url, "", e.message);
          submit.textContent = "Importar";
          throw e;
        }
        if (!$("#f-url")) return; // a pessoa fechou a janela durante a leitura
      }
      const host = hostOf(url),
        source = host && state.sources.find((s) => hostOf(s.url) === host && !socialLink(url)),
        instagram = socialLink(url) && state.sources.find((s) => /instagram/i.test(s.kind));
      editProperty(undefined, "", {
        ...data.ficha,
        url,
        photos: data.fotos,
        files,
        sourceId: source?.id || instagram?.id || "",
        newSource: url && !source && !instagram ? host : "",
        checkedAt: url ? nowDate() : "",
      });
    },
  );
}
function editLead(id, stage = stages[0]) {
  let l = lead(id) || {
    name: "",
    channel: "whatsapp",
    intent: "Indefinido",
    stage,
    budget: 0,
    city: "",
    beds: 0,
    phone: "",
    email: "",
    status: "Morno",
    consent: "Não registrado",
  };
  let m = memory(l);
  modal(
    id ? "Ficha do cliente" : "Novo cliente",
    form(
      field("Nome", "name", l.name, "text", "required maxlength=100", true) +
        field("Telefone (opcional)", "phone", l.phone, "tel") +
        field("E-mail (opcional)", "email", l.email, "email") +
        `<div class="field"><label for="f-channel">Canal principal</label><select id="f-channel" name="channel">${Object.keys(
          channels,
        )
          .map(
            (c) => `<option value="${c}" ${c === l.channel ? "selected" : ""}>${channels[c]}</option>`,
          )
          .join("")}</select></div>` +
        selectField("Objetivo", "intent", intents, l.intent) +
        selectField("Etapa", "stage", stages, l.stage) +
        field("Orçamento (R$)", "budget", l.budget, "number", "min=0 step=1") +
        field("Cidade", "city", l.city) +
        field("Quartos", "beds", l.beds, "number", "min=0 max=30") +
        selectField(
          "Tipo de imóvel",
          "type",
          ["", "Casa", "Apartamento", "Sobrado", "Terreno", "Comercial", "Kitnet", "Rural"],
          m.type,
        ) +
        selectField("Finalidade", "purpose", ["", "Moradia", "Investimento", "Férias"], m.purpose) +
        selectField("Pagamento", "payment", ["", "À vista", "Financiamento", "A definir"], m.payment) +
        field("Entrada estimada (R$)", "entry", m.entry, "number", "min=0 step=1") +
        field("Bairro / região", "neighborhood", m.neighborhood) +
        field("Preferências", "preferences", m.preferences, "text", "", true) +
        `<div class="field full"><label for="f-extra">Outros dados (um por linha, como “Pets: 2 cães”)</label><textarea id="f-extra" name="extra" rows="${Math.min(8, Object.keys(l.extra || {}).length + 2)}" maxlength="4000">${esc(extraText(l.extra))}</textarea></div>` +
        selectField("Interesse", "status", ["Frio", "Morno", "Quente"], l.status) +
        selectField(
          "Permissão para follow-up",
          "consent",
          ["Não registrado", "Autorizado", "Não deseja"],
          l.consent || "Não registrado",
          true,
        ),
      "Salvar",
      id ? "askRemove:lead:" + id : "",
    ),
    async (f) => {
      if (!f.name.trim()) {
        toast("Informe o nome.");
        return;
      }
      let known = {
        type: f.type,
        purpose: f.purpose,
        payment: f.payment,
        entry: +f.entry,
        neighborhood: f.neighborhood,
        preferences: f.preferences,
      };
      let row = {
        name: f.name.trim(),
        phone: f.phone.trim(),
        email: f.email.trim(),
        channel: f.channel,
        intent: f.intent,
        stage: f.stage,
        budget: +f.budget,
        city: f.city.trim(),
        beds: +f.beds,
        status: f.status,
        consent: f.consent,
        extra: extraFrom(f.extra),
        broker: "Rodrigo Amaral",
      };
      if (id) {
        Object.assign(l, row);
        Object.assign(memory(l), known);
        l.channels = [...new Set([...leadChannels(l), f.channel])];
      } else {
        l = {
          id: uid(),
          updated: Date.now(),
          ...row,
          ai: !real,
          messages: [],
          channels: [f.channel],
          followups: [],
          lastInbound: new Date().toISOString(),
          memory: { ...known, asked: [], presented: [], slots: [], propertyId: "" },
        };
        state.leads.unshift(l);
        selected = l.id;
      }
      if (l.consent === "Não deseja") {
        if (real && l.ai && l.chatId) await cloud.setBot(l, false);
        l.ai = false;
      }
      save();
      if (id) {
        closeModal();
        render();
      } else {
        go("leads");
      }
      toast("Ficha salva.");
    },
  );
}
function newIncoming(id = "") {
  modal(
    real ? "Registrar contato" : "Simular entrada de cliente",
    form(
      `<div class="field full"><label for="f-existing">Vincular a cliente já identificado</label><select id="f-existing" name="existing"><option value="">Novo contato</option>${state.leads
        .map(
          (l) =>
            `<option value="${esc(l.id)}" ${id === l.id ? "selected" : ""}>${esc(l.name)} · ${esc(
              leadChannels(l)
                .map((c) => channels[c])
                .join(", "),
            )}</option>`,
        )
        .join("")}</select></div>` +
        field("Nome (apenas novo contato)", "name", "", "text", "maxlength=100", true) +
        `<div class="field full"><label for="f-channel">Canal do contato</label><select id="f-channel" name="channel">${Object.keys(
          channels,
        )
          .map((c) => `<option value="${c}">${channels[c]}</option>`)
          .join("")}</select></div>` +
        field("Link do anúncio / publicação (opcional)", "originUrl", "", "url", "", true) +
        `<div class="field full"><label for="f-message">Mensagem recebida</label><textarea id="f-message" name="message" rows="4" required maxlength="2000" placeholder="Gostaria de uma casa em Campo Grande para investir..."></textarea></div>`,
      real ? "Registrar" : "Simular recebimento",
    ),
    (f) => {
      let l = f.existing ? lead(f.existing) : null;
      if (!l && !f.name.trim()) {
        toast("Informe o nome ou escolha um cliente existente.");
        return;
      }
      if (!f.message.trim()) return toast("Escreva a mensagem recebida.");
      let url = f.originUrl ? safeURL(f.originUrl) : "";
      if (f.originUrl && !url) {
        toast("Informe um link válido.");
        return;
      }
      if (!l) {
        l = {
          id: uid(),
          name: f.name.trim(),
          channel: f.channel,
          intent: "Indefinido",
          stage: "Novo contato",
          budget: 0,
          city: "",
          beds: 0,
          phone: "",
          email: "",
          broker: "Rodrigo Amaral",
          status: "Morno",
          ai: !real,
          messages: [],
          channels: [],
          consent: "Não registrado",
          followups: [],
          memory: {
            type: "",
            purpose: "",
            payment: "",
            entry: 0,
            neighborhood: "",
            preferences: "",
            asked: [],
            presented: [],
            slots: [],
            propertyId: "",
          },
        };
        state.leads.unshift(l);
      }
      l.channels = [...new Set([...leadChannels(l), f.channel])];
      if (url) {
        memory(l).originUrl = url;
        let p = state.properties.find((p) => safeURL(p.url) === url);
        if (p) memory(l).propertyId = p.id;
      }
      if (real) receiveNote(l, f.message, f.channel);
      else receive(l, f.message, f.channel, url);
      openThread(l.id, !real);
      toast(
        real
          ? "Contato registrado. Confira os dados da ficha."
          : "Mensagem simulada registrada no histórico único.",
      );
    },
  );
}
function followupSettings() {
  modal(
    "Cadência de acompanhamento",
    form(
      field("Primeiro retorno (dias)", "d1", state.followupDays[0], "number", "required min=1 max=90") +
        field(
          "Segundo retorno (dias)",
          "d2",
          state.followupDays[1],
          "number",
          "required min=1 max=90",
        ) +
        field("Último retorno (dias)", "d3", state.followupDays[2], "number", "required min=1 max=120"),
    ),
    (f) => {
      let ds = [+f.d1, +f.d2, +f.d3].sort((a, b) => a - b);
      if (new Set(ds).size !== 3) {
        toast("Informe três intervalos diferentes.");
        return;
      }
      state.followupDays = ds;
      save();
      closeModal();
      render();
      toast("Cadência atualizada.");
    },
  );
}
function draftFollowup(id) {
  let l = lead(id);
  if (!l || l.consent !== "Autorizado") return;
  let row = followupQueue().find((x) => x.l.id === id);
  if (!row) return;
  let m = memory(l),
    newOnes = selectMatches(l).filter((p) => !m.presented.includes(p.id) && isCurrent(p) && !p.demo);
  let reduced = selectMatches(l).find(
    (p) => !p.demo && isCurrent(p) && m.offeredPrices?.[p.id] > p.price && p.price > 0,
  );
  let draft = `Oi, ${l.name.split(" ")[0]}! Tudo bem? ${real ? "Aqui é o Rodrigo Amaral, corretor de imóveis." : "Aqui é a LIA, assistente do Rodrigo Amaral."} ${reduced ? `O preço anunciado do imóvel ${reduced.title}, que você conheceu, baixou para ${money(reduced.price)}. ` : newOnes.length ? `Tem uma opção que combina com a sua busca: ${listingText(newOnes[0])} ` : `Fiquei pensando na sua busca${l.city ? " em " + l.city : ""}. `}Você ainda está procurando ou prefere que eu encerre o acompanhamento?`;
  modal(
    "Rascunho de follow-up",
    `<p class="sub">Revisão humana · ${channels[lastChannel(l)]} · D+${row.day}</p><form><div class="field" style="margin-top:14px"><label for="f-text">Mensagem sugerida</label><textarea id="f-text" name="text" rows="6" required>${esc(draft)}</textarea></div><div class="info-box" style="margin-top:15px">${real ? esc(routeHint(l, lastChannel(l))) : "A mensagem será registrada somente como simulação. A API real deverá respeitar a janela do canal, os modelos aprovados e a permissão do cliente."}</div><div class="formactions">${button("Cancelar", "closeModal")}<button type="submit" class="btn primary">${real ? "Enviar" : "Registrar simulação"}</button></div></form>`,
    async (f) => {
      if (!f.text.trim()) return toast("Escreva uma mensagem.");
      if (real) await deliver(l, f.text.trim(), lastChannel(l));
      else l.messages.push(message("human", f.text, lastChannel(l), { simulated: true }));
      l.updated = Date.now();
      l.followBase = new Date().toISOString();
      l.followups.push(row.day);
      save();
      closeModal();
      render();
      toast(real ? "Retorno registrado." : "Follow-up simulado registrado (não enviado).");
    },
  );
}
function calendarSettings() {
  let c = state.calendarSettings;
  modal(
    "Disponibilidade para visitas",
    form(
      selectField(
        "Fuso horário",
        "zone",
        ["America/Sao_Paulo", "America/Cuiaba", "America/Campo_Grande"],
        c.zone,
      ) +
        field("Duração padrão (min)", "duration", c.duration, "number", "required min=15 max=180") +
        field(
          "Horários disponíveis (separe por vírgula)",
          "hours",
          c.hours.join(", "),
          "text",
          "required",
          true,
        ) +
        selectField(
          "Atender finais de semana",
          "weekend",
          ["Sim", "Não"],
          c.weekend ? "Sim" : "Não",
          true,
        ),
    ),
    (f) => {
      let times = f.hours
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (!times.length || times.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) {
        toast("Use horários no formato HH:MM.");
        return;
      }
      state.calendarSettings = {
        ...c,
        zone: f.zone,
        duration: +f.duration,
        hours: [...new Set(times)].sort(),
        weekend: f.weekend === "Sim",
      };
      save();
      closeModal();
      render();
      toast("Disponibilidade atualizada.");
    },
  );
}

const nav = [
  ["dashboard", "dashboard", "Visão geral"],
  ["inbox", "messages", "Conversas"],
  ["leads", "users", "Clientes"],
  ["pipeline", "funnel", "Funil de vendas"],
  ["calendar", "calendar", "Agenda"],
  ["properties", "home", "Imóveis"],
  ["sources", "globe", "Fontes de imóveis"],
  ["followups", "history", "Follow-ups"],
  ["lia", "spark", "Assistente LIA"],
  ["integrations", "plug", "Integrações"],
];
let leadStage = "all",
  leadIntent = "all",
  available = false,
  calDate = nowDate(),
  calView = "week",
  pipelineIntent = "all",
  followFilter = "all",
  collapsed = false;
const drafts = new Map(),
  last = (l) => l.messages.at(-1),
  lastChannel = (l) => last(l)?.channel || l.channel;
const active = (l) => !stages.slice(-2).includes(l.stage),
  pending = isPending;
const recent = () => [...state.leads].sort((a, b) => (b.updated || 0) - (a.updated || 0)),
  waitList = () => recent().filter(pending);
const upcoming = () =>
  state.appointments
    .filter((a) => a.status !== "Cancelada" && a.status !== "Realizada" && a.date >= nowDate())
    .sort(byTime);
const byTime = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
const inList = (text, ...args) =>
  norm(args.join(" ")).includes(norm(text).trim()) ||
  (/^[-()\d\s+]+$/.test(text) &&
    args.some((x) =>
      String(x || "")
        .replace(/\D/g, "")
        .includes(text.replace(/\D/g, "")),
    ));
const colors = ["#b4d94b", "#76c674", "#39b79b", "#2d929a", "#235e79", "#102f4b", "#da7777"];
const groups = [
  ["whatsapp", "WhatsApp", "#25b875"],
  ["instagram", "Instagram", "#dd5d98"],
  ["facebook", "Facebook", "#3c77e1"],
  ["email", "E-mail", "#eca644"],
  ["site", "Site", "#8364d7"],
];
const group = (ch) =>
  ({ ig_comment: "instagram", fb_comment: "facebook", meta_ads: "facebook" })[ch] || ch;
const chanIcon = (ch) =>
  `<span class="channelicon ${esc(group(ch))}" title="${esc(channels[ch] || "")}">${icon({ email: "mail", site: "globe" }[ch] || group(ch))}</span>`;
const avatar = (l, ch = false) =>
  `<span class="avatar av${[...l.name].reduce((s, c) => s + c.charCodeAt(0), 0) % 6}">${esc(initials(l.name))}${ch ? chanIcon(lastChannel(l)) : ""}</span>`;
const photo = (p, cls = "") =>
  safeURL(p?.photos?.[0])
    ? `<img class="photo ${cls}" src="${esc(safeURL(p.photos[0]))}" alt="Foto de ${esc(p.title)}" loading="lazy">`
    : p?.demo && /^p[1-6]$/.test(p.id)
    ? `<img class="photo ${cls}" src="/assets/${p.id}.webp" alt="Foto ilustrativa de ${esc(p.title)}" loading="lazy">`
    : `<span class="photo placeholder ${cls}">${icon(p?.type === "Terreno" ? "land" : "building2")}</span>`;
const btnIcon = (i, action, label, cls = "") =>
  `<button type="button" class="iconbtn ${cls}" data-action="${esc(action)}" title="${esc(label)}" aria-label="${esc(label)}">${icon(i)}</button>`;
const link = (label, action, i = "arrowR") =>
  `<button type="button" class="textbtn" data-action="${esc(action)}">${esc(label)}${i ? icon(i) : ""}</button>`;
const head = (name, extra = "", hint = "") =>
  `<div class="section-head"><div><h2>${esc(name)}</h2>${hint ? `<p class="sub">${esc(hint)}</p>` : ""}</div>${extra}</div>`;
const title = (name, sub, actions = "") =>
  `<div class="pagetitle"><div><h1>${esc(name)}</h1><p class="sub">${esc(sub)}</p></div><div class="actions">${actions}</div></div>`;
const empty = (t, content = "", i = "box") =>
  `<div class="empty">${icon(i)}<p>${esc(t)}</p>${content}</div>`;
const hint = (t, i = "info") => `<div class="info-box">${icon(i)}<span>${esc(t)}</span></div>`;
const pill = (t, cls = "") => `<span class="pill ${cls}">${esc(t)}</span>`;
const badge = (stage) =>
  `<span class="stage"><i style="--c:${colors[stages.indexOf(stage)]}"></i>${esc(stage)}</span>`;
const select = (id, label, opts, val) =>
  `<select aria-label="${esc(label)}" id="${id}">${opts.map(([k, v]) => `<option value="${esc(k)}" ${k === val ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>`;
const opt = (arr, all) => [["all", all], ...arr.map((c) => [c, c])];
const searchBox = (id, label, q = "") =>
  `<label class="search">${icon("search")}<input type="search" autocomplete="off" id="${id}" placeholder="${esc(label)}" aria-label="${esc(label)}" value="${esc(q)}"></label>`;
const formPick = (k, title, opts, val) =>
  `<div class="field full"><label for="f-${k}">${title}</label>${select("f-" + k, title, opts, val).replace("<select ", `<select name="${k}" `)}</div>`;
const localDate = (d, format) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", format);
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const longDate = (d) => cap(localDate(d, { dateStyle: "full" }));
const shortDate = (d) => localDate(d, { day: "2-digit", month: "2-digit" });
const region = () =>
  state.calendarSettings.zone === "America/Sao_Paulo" ? "Horário de Brasília" : "Horário de MS";
const $modal = $("#modal");
function toast(text) {
  if ($modal.open) {
    let el = $("#formError");
    if (el) {
      el.textContent = text;
      el.scrollIntoView({ block: "nearest" });
    }
    return;
  }
  const el = $("#toast");
  el.textContent = storageError
    ? "O navegador bloqueou a gravação. Alterações apenas nesta sessão."
    : text;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (el.hidden = true), 3600);
}
function modal(name, body, handler, cls = "") {
  $modal.className = cls;
  $modal.innerHTML = `<div class="modalbox"><div class="modalhead"><h2 id="modalTitle">${esc(name)}</h2>${btnIcon("close", "closeModal", "Fechar")}</div><div class="modalcontent">${body}<p id="formError" role="alert"></p></div></div>`;
  if (handler)
    $("#modal form").onsubmit = async (e) => {
      e.preventDefault();
      const submit = e.currentTarget.querySelector('[type="submit"]');
      if (submit.disabled) return;
      $("#formError").textContent = "";
      submit.disabled = true;
      try {
        await handler(Object.fromEntries(new FormData(e.currentTarget)));
      } catch (error) {
        toast(error.message);
      }
      submit.disabled = false;
    };
  if (!$modal.open) $modal.showModal();
  $modal.scrollTop = 0;
  if (cls === "searchmodal" || innerWidth > 700)
    $("#modal input,#modal select,#modal textarea")?.focus({ preventScroll: true });
}
function closeModal() {
  if ($modal.open) $modal.close();
  $modal.replaceChildren();
}
function go(p) {
  closeModal();
  page = p;
  mobileChat = false;
  query = searchLead = searchProp = "";
  leadStage = leadIntent = filter = propFilter = pipelineIntent = followFilter = "all";
  available = false;
  leadOrigin = "all";
  calDate = nowDate();
  calView = "week";
  render();
  window.scrollTo(0, 0);
  if (real && p === "lia") loadBot();
  if (real && p === "integrations") loadAds(), loadGoogle();
  if (real && p === "calendar" && !GCAL.info) loadGoogle();
}
function openThread(id, asClient = false) {
  closeModal();
  page = "inbox";
  selected = id;
  filter = "all";
  query = "";
  mobileChat = true;
  simulate = asClient;
  render();
  window.scrollTo(0, 0);
  if (real) cloud.openThread(lead(id));
}
const branding = `<span class="symbol" aria-hidden="true"></span><span class="brandname">Rodrigo <b>Amaral</b><small>Corretor de imóveis</small></span>`;
function navItem([k, i, t], count) {
  return `<button data-action="go:${k}" ${page === k ? 'aria-current="page"' : ""}>${icon(i)}<span>${t}</span>${k === "inbox" && count ? `<b>${count}</b>` : k === "lia" && (real ? cloud.channel : state.aiEnabled) ? '<i class="online"></i>' : ""}</button>`;
}
function sidebar(count, mobile = false) {
  return `<div class="sidebody"><div class="brand">${branding}${mobile ? btnIcon("close", "closeModal", "Fechar menu") : ""}</div><nav aria-label="Menu principal">${nav.map((n, j) => (j === 0 ? '<div class="navgroup">Principal</div>' : j === 5 ? '<div class="navgroup">Portfólio</div>' : j === 7 ? '<div class="navgroup">Automação</div>' : "") + navItem(n, count)).join("")}</nav><div class="sidefoot">${navItem(["settings", "settings", "Configurações"])}${real ? "" : `<button class="demo" data-action="demo">${icon("eye")}<span>Modo demonstração</span>${icon("chevron")}</button>`}</div></div>`;
}
function shell(body) {
  let count = waitList().length;
  return `<div class="shell ${collapsed ? "collapsed" : ""} ${page === "inbox" ? "inbox-shell" : ""}"><aside class="sidebar">${sidebar(count)}</aside><div class="workspace">
  <header class="topbar"><div class="topTitle">${btnIcon("panel", "collapse", collapsed ? "Expandir menu" : "Recolher menu")}<strong>${page === "settings" ? "Configurações" : currentTitle()}</strong></div><button class="mobilebrand" data-action="go:dashboard" aria-label="Rodrigo Amaral • Início">${branding}</button>
  <button class="global" data-action="search" aria-label="Buscar clientes ou imóveis">${icon("search")}<span>Buscar clientes, imóveis...</span><kbd>Ctrl K</kbd></button>
  <button class="notify iconbtn" data-action="notifications" aria-label="Notificações, ${count} conversas pendentes">${icon("bell")}${count ? "<i></i>" : ""}</button>
  <button class="profile" data-action="profile" aria-label="Perfil de Rodrigo Amaral"><span class="avatar">RA</span><span>Rodrigo Amaral<small>CRECI/MS 6256</small></span>${icon("down")}</button>${real ? "" : '<button class="minidemo" data-action="demo">Demo</button>'}</header>
  <main id="main" class="page-${page}">${storageError ? hint("Gravação local indisponível. Exporte seus dados antes de sair.", "warning") : ""}${body}</main></div>
  <nav class="bottom" aria-label="Acesso rápido">${[
    ["dashboard", "dashboard", "Início"],
    ["inbox", "messages", "Conversas"],
    ["quick", "plus", "Criar"],
    ["calendar", "calendar", "Agenda"],
    ["more", "menu", "Mais"],
  ]
    .map(
      ([key, i, t]) =>
        `<button type="button" data-action="${["quick", "more"].includes(key) ? key : "go:" + key}" class="tab-${key}" ${page === key || (key === "more" && !["dashboard", "inbox", "calendar"].includes(page)) ? 'aria-current="page"' : ""}><span>${icon(i)}${key === "inbox" && count ? `<b>${count}</b>` : ""}</span>${t}</button>`,
    )
    .join("")}</nav></div>`;
}

// Operational overview
const kpi = (name, value, i, cls, action) =>
  `<button class="card stat ${cls}" data-action="${action}"><span class="tile">${icon(i)}</span><span><span class="statname">${name}</span><strong>${value}</strong></span>${icon("chevron")}</button>`;
function funnelChart() {
  const win = state.leads.filter((l) => l.stage !== stages[6]),
    labels = [
      "Novo contato",
      "Qualificado",
      "Imóveis apresentados",
      "Visita agendada",
      "Proposta",
      "Fechado",
    ];
  return `<section class="card panel funnel">${head("Funil de vendas", link("Ver funil", "go:pipeline"))}
  <div class="fchart">${labels
    .map((t, i) => {
      let n = win.filter((l) => l.stage === stages[i]).length;
      return `<button class="fline" data-action="stage:${i}" style="--c:${colors[i]};--cut:${i * 6.8}%"><span class="band"></span><i></i><span>${t}</span><b>${n}</b><em>${win.length ? Math.round((n / win.length) * 100) : 0}%</em></button>`;
    })
    .join("")}</div></section>`;
}
function origins() {
  const total = state.leads.length;
  let start = 0,
    segments = [];
  const legend = groups
    .map(([key, label, color]) => {
      let n = state.leads.filter((l) => group(l.channel) === key).length,
        pct = (n * 100) / (total || 1);
      segments.push(`${color} ${start}% ${start + pct}%`);
      start += pct;
      return `<button data-action="origin:${key}" style="--c:${color}">${chanIcon(key)}<span>${label}</span><b>${n}</b><em>${Math.round(pct)}%</em></button>`;
    })
    .join("");
  return `<section class="card panel origins">${head("Origem dos clientes", link("Ver clientes", "go:leads"))}<div class="chartbody"><div class="donut" style="background:conic-gradient(${segments.join(",")})"><div><b>${total}</b>Clientes</div></div><div class="legend">${legend}</div></div></section>`;
}
const msgDay = (m) =>
  m?.at
    ? new Date(m.at).toLocaleDateString("sv-SE", { timeZone: state.calendarSettings.zone })
    : "";
const dayLabel = (d) =>
  d === nowDate() ? "Hoje" : d === datePlus(nowDate(), -1) ? "Ontem" : shortDate(d);
const msgWhen = (m) => {
  const d = msgDay(m);
  return d && d !== nowDate() ? dayLabel(d) : m?.time || "";
};
function convoRow(l, asThread = false) {
  const msg = last(l);
  return `<button class="conv-row ${asThread && selected === l.id ? "selected" : ""}" data-action="${asThread ? "thread" : "open"}:${esc(l.id)}">${avatar(l, true)}<span class="rowcontent"><b>${esc(l.name)}</b><small>${esc(l.handoff ? "Aguardando você · " + (msg?.text || "") : msg ? (msg.from === "client" ? "" : msg.from === "lia" ? (real ? "Robô · " : "LIA · ") : "Você · ") + msg.text.replace(/\*([^*\n]+)\*/g, "$1") : "Sem mensagens")}</small></span><span class="msgtime">${esc(msgWhen(msg))}${pending(l) ? '<i aria-label="Pendente"></i>' : ""}</span></button>`;
}
function apptRow(a, compact = false) {
  const p = prop(a.propertyId),
    l = lead(a.leadId);
  return `<button class="visitrow ${a.status === "Cancelada" ? "cancelled" : ""}" data-action="visit:${esc(a.id)}"><span class="hour">${esc(a.time)}</span><i class="vline v${["Confirmada", "A confirmar", "Realizada"].indexOf(a.status)}"></i><span class="rowcontent"><b>${esc(p?.title || "Imóvel a confirmar")}</b><small>${esc(l?.name || "Cliente")}</small></span>${compact ? "" : pill(a.status, a.status === "Confirmada" ? "green" : a.status === "A confirmar" ? "amber" : "")}${photo(p)}${compact ? "" : icon("chevron")}</button>`;
}
function dashboard() {
  const appts = state.appointments
    .filter((a) => a.date === nowDate() && a.status !== "Cancelada")
    .sort(byTime);
  const next = upcoming()[0],
    openDays = Array.from({ length: 7 }, (_, i) => datePlus(nowDate(), i));
  const freeDay = () =>
    `<div class="freeDay"><div class="miniweek">${openDays.map((d, i) => `<button data-action="openDay:${d}" aria-label="${longDate(d)}" class="${i ? "" : "today"}"><small>${localDate(d, { weekday: "short" }).replace(".", "")}</small><b>${d.slice(-2)}</b></button>`).join("")}</div>${next ? `<small>Próxima visita · ${displayDate(next.date)}</small>${apptRow(next, true)}` : `<div class="freeNote"><small>Sem visitas para hoje.</small>${button("Agendar visita", "newAppointment", false, "plus")}</div>`}</div>`;
  const hot = recent()
    .filter((l) => l.messages.length)
    .slice(0, 4);
  return `<div class="hero"><div><span>${icon("calendar")}${longDate(nowDate())}</span><h1>Olá, Rodrigo<span>!</span></h1>
  <div class="actions">${button("Novo cliente", "newLead", true, "plus")}${button("Agendar visita", "newAppointment", false, "calendarPlus")}</div></div></div>
  <div class="stats">${kpi("Clientes ativos", state.leads.filter(active).length, "users", "sky", "active")}${kpi("Conversas pendentes", waitList().length, "messages", "mint", "pending")}${kpi("Visitas agendadas", upcoming().length, "calendarCheck", "violet", "upcoming")}${kpi("Imóveis disponíveis", state.properties.filter(isCurrent).length, "home", "gold", "available")}</div>
  <div class="dashboardgrid">${funnelChart()}<section class="card panel agendaMini">${head("Agenda de hoje", link("Ver agenda", "go:calendar"))}
  <div class="todays">${
    appts
      .slice(0, 3)
      .map((a) => apptRow(a, true))
      .join("") || freeDay()
  }</div>
  ${appts.length > 3 ? link(`Mais ${appts.length - 3} hoje`, "go:calendar") : ""}</section>
  <section class="card panel recent">${head("Conversas recentes", link("Ver todas", "go:inbox"))}${hot.map((l) => convoRow(l)).join("") || empty("Ainda não há mensagens aqui.", button(real ? "Registrar contato" : "Simular entrada", "newIncoming"))}</section>${origins()}</div>`;
}
let leadOrigin = "all";
const stageMenu = (l) =>
  `<select aria-label="Etapa de ${esc(l.name)}" class="stageMenu" data-stage="${esc(l.id)}" style="--c:${colors[stages.indexOf(l.stage)]}">${options(stages, l.stage)}</select>`;
function leads() {
  const list = recent().filter(
    (l) =>
      inList(searchLead, l.name, l.city, l.phone, l.email, l.intent, l.memory?.neighborhood) &&
      (leadStage === "all" || (leadStage === "active" ? active(l) : l.stage === leadStage)) &&
      (leadIntent === "all" || l.intent === leadIntent) &&
      (leadOrigin === "all" || group(l.channel) === leadOrigin),
  );
  return (
    title(
      "Clientes",
      `${list.length} de ${state.leads.length} cadastros`,
      button("Novo cliente", "newLead", true, "plus"),
    ) +
    `<div class="filters">${searchBox("leadSearch", "Nome, telefone, cidade...", searchLead)}${select("leadStage", "Etapa", [["all", "Todas as etapas"], ["active", "Clientes ativos"], ...stages.map((t) => [t, t])], leadStage)}${select("leadIntent", "Objetivo", opt(intents, "Todos os objetivos"), leadIntent)}${select("originFilter", "Origem", [["all", "Todas as origens"], ...groups], leadOrigin)}</div>
  <div class="card clients"><div class="clientrow rowhead"><span>Cliente</span><span>Objetivo</span><span>Orçamento</span><span>Etapa</span><span>Ações</span></div>${list.map((l) => `<div class="clientrow"><button class="person" data-action="brief:${l.id}">${avatar(l, true)}<span class="rowcontent"><b>${esc(l.name)}</b><small>${esc(l.city || channels[l.channel])}</small></span></button><span>${esc(l.intent)}</span><span>${l.budget ? money(l.budget) : "A definir"}</span>${stageMenu(l)}<div class="rowactions">${btnIcon("messages", "open:" + l.id, "Conversar com " + l.name)}${btnIcon("calendarPlus", "newAppointment:" + l.id, "Agendar com " + l.name)}${btnIcon("edit", "editLead:" + l.id, "Editar " + l.name)}</div></div>`).join("") || (state.leads.length ? empty("Nenhum cliente com esses critérios.", button("Limpar filtros", "go:leads"), "search") : empty("Nenhum cliente ainda. Quem chamar no WhatsApp do robô aparece aqui sozinho.", button("Novo cliente", "newLead", true, "plus"), "users"))}</div>`
  );
}
function pipeline() {
  const list = state.leads.filter((l) => pipelineIntent === "all" || l.intent === pipelineIntent);
  return (
    title(
      "Funil de vendas",
      "Arraste os cartões ou escolha a etapa em cada oportunidade.",
      button("Novo cliente", "newLead", true, "userPlus"),
    ) +
    `<div class="filters">${select("pipelineIntent", "Objetivo", opt(intents, "Todos os objetivos"), pipelineIntent)}${select("jump", "Ir para etapa", [["", "Ir para etapa"], ...stages.map((s, i) => [String(i), s])], "")}<div class="rowactions navarrows">${btnIcon("prev", "left", "Etapas anteriores")}${btnIcon("chevron", "right", "Próximas etapas")}</div></div>
  <div class="kanban">${stages
    .map((s, i) => {
      let cards = list.filter((l) => l.stage === s);
      return `<section id="lane${i}" class="lane" data-drop="${s}"><div>${badge(s)}<b>${cards.length}</b></div>${cards.map((l) => `<article class="card deal" draggable="true" data-drag="${l.id}"><button class="person" data-action="brief:${l.id}">${avatar(l, true)}<span class="rowcontent"><b>${esc(l.name)}</b><small>${esc(l.intent)} · ${esc(l.city || "Sem cidade")}</small></span>${icon("grip")}</button><div class="dealprice">${l.budget ? money(l.budget) : "A definir"} ${pill(l.status, l.status === "Quente" ? "amber" : "")}</div><div>${stageMenu(l)}${btnIcon("messages", "open:" + l.id, "Conversar")}</div></article>`).join("")}<button class="addcard" data-action="laneLead:${i}">${icon("plus")}Novo cliente</button></section>`;
    })
    .join("")}</div>`
  );
}

// Local catalog and sources
const pPrice = (p) =>
  p.price
    ? money(p.price) +
      (p.intent === "Temporada" ? " /dia" : p.intent === "Locação anual" ? " /mês" : "")
    : "Sob consulta";
const pFacts = (p) =>
  `<div class="facts">${[
    ["bed", p.beds, "quartos"],
    ["bath", p.baths, "banheiros"],
    ["area", p.area, "m²"],
  ]
    .filter((x) => x[1])
    .map(([i, n, t]) => `<span>${icon(i)}${n} ${n === 1 ? t.replace(/s$/, "") : t}</span>`)
    .join("")}</div>`;
const pStatus = (p) =>
  isCurrent(p)
    ? pill("Disponível", "green")
    : pill(p.status === "Disponível" ? "Revisar anúncio" : p.status, "amber");
function properties() {
  const list = state.properties.filter(
    (p) =>
      (propFilter === "all" || p.intent === propFilter) &&
      (!available || isCurrent(p)) &&
      inList(searchProp, p.title, p.type, p.neighborhood, p.city, sourceById(p.sourceId)?.name),
  );
  return (
    title(
      "Imóveis",
      `${list.length} ${list.length === 1 ? "imóvel" : "imóveis"} no catálogo${real ? "" : " · Fotos ilustrativas"}`,
      button("Fontes", "go:sources", false, "globe") +
        (real && propertyLink({ code: "x", status: "Disponível" }) ? sourceLink(location.origin + "/", "Ver catálogo ↗") : "") + button(real ? "Importar por print ou link" : "Importar por link", "importProperty", false, "link") +
        button("Novo imóvel", "newProperty", true, "plus"),
    ) +
    `<div class="filters">${searchBox("propSearch", "Imóvel, cidade, bairro ou fonte...", searchProp)}${select("propFilter", "Modalidade", opt(["Comprar", "Locação anual", "Temporada"], "Todas as modalidades"), propFilter)}<label class="check"><input type="checkbox" id="available" ${available ? "checked" : ""}>Só disponíveis</label></div>
  <div class="grid3">${list.map((p) => `<article class="card property"><button data-action="property:${p.id}"><div>${photo(p)}${pStatus(p)}${p.photos?.length > 1 ? `<span class="photocount">${p.photos.length} fotos</span>` : ""}</div><div class="ptext"><span>${p.code ? "Cód. " + esc(p.code) + " · " : ""}${esc(p.intent === "Comprar" ? "Venda" : p.intent)} · ${esc(sourceById(p.sourceId)?.name || (p.demo ? "Exemplo" : "Próprio"))}</span><h2>${esc(p.title)}</h2><p>${icon("pin")}${esc([p.neighborhood, p.city].filter(Boolean).join(", "))}</p>${pFacts(p)}</div></button><div class="pfoot"><strong>${pPrice(p)}</strong>${btnIcon("edit", "editProperty:" + p.id, "Editar " + p.title)}${btnIcon("calendarPlus", "newAt:" + p.id, "Agendar visita")}</div></article>`).join("") || (state.properties.length ? empty("Nenhum imóvel encontrado.", button("Limpar filtros", "go:properties"), "home") : empty("Cadastre o primeiro imóvel para o CRM sugerir aos clientes.", button(real ? "Importar por print ou link" : "Importar por link", "importProperty", true, "link"), "home"))}</div>`
  );
}
const facts = (rows) =>
  `<dl>${rows
    .filter((x) => !!x[1])
    .map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`)
    .join("")}</dl>`;
function propertyInfo(id) {
  let p = prop(id);
  if (!p) return;
  const botLink =
    real && p.code && isCurrent(p) && p.intent !== "Temporada" && cloud.channel?.numero_exibicao
      ? waLink(cloud.channel.numero_exibicao, `Olá! Tenho interesse no imóvel cód. ${p.code}`)
      : "";
  modal(
    p.title,
    `${p.photos?.length > 1 ? `<div class="gallery" tabindex="0" aria-label="Fotos do imóvel">${p.photos.map((src, i) => `<img src="${esc(safeURL(src))}" alt="Foto ${i + 1} de ${p.photos.length}" loading="lazy">`).join("")}</div><p class="sub">${p.photos.length} fotos · deslize para o lado</p>` : photo(p, "bigphoto")}<div class="section-head"><h2>${pPrice(p)}</h2>${pStatus(p)}</div>${pFacts(p)}${facts(
      [
        ["Código", p.code],
        ["Modalidade", p.intent === "Comprar" ? "Venda" : p.intent],
        ["Cidade", p.city],
        ["Bairro", p.neighborhood],
        ["Endereço", [p.address, p.details?.complement].filter(Boolean).join(", ")],
        ...ficha.resumo(p),
        ["Observações", p.notes],
        ["Origem", sourceById(p.sourceId)?.name || "Catálogo interno"],
        ["Conferência", p.checkedAt && displayDate(p.checkedAt)],
        ["Preço anterior", p.priceHistory?.length ? money(p.priceHistory.at(-1).old) : null],
      ],
    )}${p.demo ? hint("Imóvel e foto de demonstração.") : p.sourceId && !isCurrent(p) ? hint("Confira o anúncio antes de recomendar este imóvel.", "warning") : ""}${ficha.linkDoMapa(p.details) ? `<p>${sourceLink(ficha.linkDoMapa(p.details), "Abrir no mapa ↗")}</p>` : ""}${safeURL(p.url) ? `<p class="sub"><a href="${esc(safeURL(p.url))}" target="_blank" rel="noopener noreferrer">Anúncio de origem ↗</a> · só para você</p>` : ""}<div class="formactions">${adPhotos(p).length ? button("Criar anúncio", "adMaker:" + id, true, "spark") : ""}${propertyLink(p) ? sourceLink(propertyLink(p), "Ver página ↗") + button("Copiar link do imóvel", "copyPage:" + id, false, "link") : ""}${botLink ? button("Copiar link do WhatsApp", "copyLink:" + id, false, "link") : ""}${button("Editar", "editProperty:" + id, false, "edit")}${button("Agendar visita", "newAt:" + id, true, "calendarPlus")}</div>`,
  );
}
// ---------------------------------------------------------------- anúncio (feed, story, status)
const adPhotos = (p) =>
  p.photos?.length
    ? p.photos.map((x) => safeURL(x)).filter(Boolean)
    : p.demo && /^p[1-6]$/.test(p.id)
      ? [`/assets/${p.id}.webp`]
      : [];
const seg = (name, list, val) =>
  `<div class="seg" role="radiogroup">${list.map(([v, t, off]) => `<label><input type="radio" name="${name}" value="${v}" ${v === val ? "checked" : ""} ${off ? "disabled" : ""}><span>${t}</span></label>`).join("")}</div>`;
function adMaker(id) {
  const p = prop(id);
  if (!p) return;
  const fotos = adPhotos(p);
  if (!fotos.length) return toast("Adicione fotos ao imóvel para criar o anúncio.");
  const o = {
    formato: "feed",
    modelo: "foto",
    principal: 0,
    chamada: anuncio.chamadaPadrao(p),
    titulo: p.title,
    destaque: "",
    mostrarPreco: true,
    extras: 0,
  };
  let slides = [],
    vez = 0,
    legendaPropria = false,
    espera;
  modal(
    "Criar anúncio",
    `<div class="admaker"><div class="adpreview"><canvas id="adMain" width="1080" height="1350" role="img" aria-label="Prévia do anúncio"></canvas><div class="adstrip" id="adStrip"></div><p class="sub" id="adNote"></p></div>
    <form class="adform">
      <div class="field full"><span class="label">Onde vai postar</span>${seg("formato", [["feed", "Feed (4:5)"], ["story", "Story e Status (9:16)"]], o.formato)}</div>
      <div class="field full"><span class="label">Modelo</span>${seg("modelo", [["foto", "Foto inteira"], ["moldura", "Moldura"], ["mosaico", "Mosaico", fotos.length < 3]], o.modelo)}</div>
      ${fotos.length > 1 ? `<div class="field full"><span class="label">Foto principal</span><div class="adthumbs">${fotos.map((src, i) => `<label><input type="radio" name="principal" value="${i}" ${i ? "" : "checked"}><img src="${esc(src)}" alt="Foto ${i + 1}" loading="lazy"></label>`).join("")}</div></div>` : ""}
      ${field("Chamada", "chamada", o.chamada, "text", 'maxlength="34"', true)}
      ${field("Título", "titulo", o.titulo, "text", 'maxlength="90"', true)}
      ${field("Destaque (opcional)", "destaque", "", "text", 'maxlength="34" placeholder="Aceita financiamento" list="destaques"', true)}
      <datalist id="destaques"><option value="Aceita financiamento"><option value="Pronto para morar"><option value="Oportunidade"><option value="Baixou o preço"><option value="Aceita permuta"><option value="Lançamento"></datalist>
      <label class="check full"><input type="checkbox" name="mostrarPreco" checked>Mostrar o preço</label>
      ${fotos.length > 1 ? `<div class="field full"><label for="f-extras">Mais fotos depois da arte</label><select id="f-extras" name="extras">${[[0, "Só a arte principal"], [3, "+ 3 fotos e convite"], [6, "+ 6 fotos e convite"], [9, "+ até 9 fotos e convite"]].filter(([n]) => n <= Math.max(3, fotos.length - 1)).map(([n, t]) => `<option value="${n}">${t}</option>`).join("")}</select></div>` : ""}
      <div class="field full"><label for="adCaption">Legenda</label><textarea id="adCaption" rows="9" maxlength="2200"></textarea></div>
      <div class="formactions adactions"><button type="button" class="btn primary" id="adShare">${icon("send")}Compartilhar</button><button type="button" class="btn" id="adDown">${icon("download")}Baixar</button><button type="button" class="btn" id="adCopy">${icon("link")}Copiar legenda</button>${real ? `<button type="button" class="btn" id="adPaid">${icon("send")}Anunciar pago</button>` : ""}</div>
      <p class="sub">No celular, “Compartilhar” abre a lista de apps: escolha Instagram (Feed ou Stories) ou WhatsApp (Meu status). A legenda vai copiada para você colar.</p>
    </form></div>`,
    null,
    "admodal",
  );
  const box = $("#modal .adform"),
    main = $("#adMain"),
    strip = $("#adStrip"),
    cap = $("#adCaption");
  const ler = () => {
    const f = new FormData(box);
    Object.assign(o, {
      formato: f.get("formato"),
      modelo: f.get("modelo"),
      principal: +(f.get("principal") || 0),
      chamada: f.get("chamada").trim() || anuncio.chamadaPadrao(p),
      titulo: f.get("titulo").trim(),
      destaque: f.get("destaque").trim(),
      mostrarPreco: f.get("mostrarPreco") === "on",
      extras: +(f.get("extras") || 0),
    });
  };
  const desenhar = async () => {
    const minha = ++vez;
    ler();
    if (!legendaPropria) cap.value = anuncio.legenda(p, o);
    const ordem = [...fotos.slice(o.principal), ...fotos.slice(0, o.principal)];
    const opts = { ...o, fotos: ordem };
    await anuncio.prepararFontes();
    const base = document.createElement("canvas");
    try {
      await anuncio.capa(base, p, opts);
    } catch (e) {
      if (minha === vez) $("#adNote").textContent = e.message;
      return;
    }
    const extras = [];
    for (const src of ordem.slice(1, 1 + o.extras)) {
      const c = document.createElement("canvas");
      if (await anuncio.fotoExtra(c, p, opts, src, extras.length + 2, 0)) extras.push(c);
    }
    let fim = null;
    if (extras.length) {
      fim = document.createElement("canvas");
      await anuncio.convite(fim, p, opts);
    }
    if (minha !== vez || !main.isConnected) return;
    const total = 1 + extras.length + (fim ? 1 : 0);
    // numera as fotos agora que o total é conhecido
    for (const [i, c] of extras.entries()) await anuncio.fotoExtra(c, p, opts, ordem[1 + i], i + 2, total);
    if (minha !== vez) return;
    main.width = base.width;
    main.height = base.height;
    main.getContext("2d").drawImage(base, 0, 0);
    slides = [base, ...extras, ...(fim ? [fim] : [])];
    strip.replaceChildren(
      ...(slides.length > 1
        ? slides.map((c, i) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = i ? "" : "on";
            b.setAttribute("aria-label", `Ver imagem ${i + 1} de ${slides.length}`);
            const t = document.createElement("canvas");
            t.width = c.width / 6;
            t.height = c.height / 6;
            t.getContext("2d").drawImage(c, 0, 0, t.width, t.height);
            b.append(t);
            b.onclick = () => {
              main.getContext("2d").drawImage(c, 0, 0);
              strip.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
            };
            return b;
          })
        : []),
    );
    const faltou = o.extras && extras.length < Math.min(o.extras, ordem.length - 1);
    $("#adNote").textContent =
      (slides.length > 1 ? `${slides.length} imagens${o.formato === "feed" ? " para o carrossel" : " em sequência"}. ` : "") +
      (faltou ? "Algumas fotos não puderam ser usadas." : "");
  };
  const arquivos = () =>
    Promise.all(
      slides.map(
        (c, i) =>
          new Promise((ok, erro) =>
            c.toBlob(
              (b) =>
                b
                  ? ok(new File([b], `imovel-${p.code || "anuncio"}-${o.formato}-${i + 1}.jpg`, { type: "image/jpeg" }))
                  : erro(new Error("Não foi possível gerar a imagem.")),
              "image/jpeg",
              0.92,
            ),
          ),
      ),
    );
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(cap.value);
      return true;
    } catch {
      cap.select();
      return false;
    }
  };
  const aviso = (t) => ($("#adNote").textContent = t);
  box.addEventListener("submit", (e) => e.preventDefault());
  box.addEventListener("input", (e) => {
    if (e.target === cap) {
      legendaPropria = true;
      return;
    }
    clearTimeout(espera);
    espera = setTimeout(desenhar, e.target.type === "text" ? 250 : 0);
  });
  $("#adCopy").onclick = async () => aviso((await copiar()) ? "Legenda copiada." : "Selecione a legenda e copie.");
  $("#adDown").onclick = async () => {
    try {
      for (const f of await arquivos()) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(f);
        a.download = f.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        await new Promise((ok) => setTimeout(ok, 350));
      }
      aviso(slides.length > 1 ? `${slides.length} imagens baixadas.` : "Imagem baixada.");
    } catch (e) {
      aviso(e.message);
    }
  };
  $("#adShare").onclick = async () => {
    const copiou = await copiar();
    let files;
    try {
      files = await arquivos();
    } catch (e) {
      return aviso(e.message);
    }
    if (!navigator.canShare?.({ files })) {
      $("#adDown").click();
      return aviso("Este aparelho não compartilha imagens direto. Baixei as imagens para você postar.");
    }
    try {
      await navigator.share({ files });
      aviso(copiou ? "Pronto. A legenda está copiada: é só colar." : "Pronto.");
    } catch (e) {
      if (e.name !== "AbortError") aviso("Não deu para compartilhar. Use “Baixar”.");
    }
  };
  if (real)
    $("#adPaid").onclick = () => {
      if (!slides.length) return aviso("Espere a arte ficar pronta.");
      const art = { formato: o.formato, legenda: cap.value, propria: legendaPropria, preco: o.mostrarPreco, titulo: o.titulo || p.title };
      // Versão B: a mesma arte abrindo com a foto seguinte
      const outra = (o.principal + 1) % fotos.length;
      art.blobB = async () => {
        if (fotos.length < 2) return null;
        const c = document.createElement("canvas");
        await anuncio.capa(c, p, { ...o, fotos: [...fotos.slice(outra), ...fotos.slice(0, outra)] });
        return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.92));
      };
      slides[0].toBlob((blob) => (blob ? paidAd(p, { ...art, blob }) : aviso("Não foi possível gerar a imagem.")), "image/jpeg", 0.92);
    };
  desenhar();
}
function sourcePage() {
  return (
    title(
      "Fontes de imóveis",
      "Vincule anúncios por link e registre a data da conferência.",
      button("Adicionar fonte", "newSource", true, "plus"),
    ) +
    hint(
      "A consulta aos portais é manual. A LIA só sugere anúncios externos de fontes ativas, disponíveis e conferidos nos últimos sete dias.",
    ) +
    `<div class="two">${state.sources.map((s) => `<article class="card panel provider"><div class="section-head"><span class="tile">${icon(s.kind.startsWith("Instagram") ? "instagram" : "globe")}</span>${pill(s.enabled ? "Ativa" : "Pausada", s.enabled ? "green" : "")}${btnIcon("edit", "editSource:" + s.id, "Editar fonte")}</div><h2>${esc(s.name)}</h2><p class="sub">${esc(s.region)} · ${state.properties.filter((p) => p.sourceId === s.id).length} imóveis</p><p>${esc(s.notes)}</p><div class="actions">${sourceLink(s.url, "Abrir fonte ↗")}${button("Vincular imóvel", "linkProperty:" + s.id, false, "link")}</div></article>`).join("")}</div>`
  );
}
// Calendar
const appointment = (id) => state.appointments.find((a) => a.id === id);
const blockText = (b) =>
  `${b.to && b.to !== b.from ? `${shortDate(b.from)} a ${shortDate(b.to)}` : longDate(b.from)}${b.note ? ` · ${b.note}` : ""}`;
const blockKey = (b) => b.from + "_" + (b.to || b.from);
function blockDays() {
  const start = calDate < nowDate() ? nowDate() : calDate;
  modal(
    "Bloquear dias",
    form(
      field("De", "from", start, "date", `required min="${nowDate()}"`) +
        field("Até", "to", start, "date", `required min="${nowDate()}"`) +
        field("Motivo (só você vê)", "note", "", "text", 'maxlength="60" placeholder="Serviço, viagem, folga..." list="motivos"', true) +
        '<datalist id="motivos"><option value="Serviço"><option value="Viagem"><option value="Folga"></datalist>' +
        `<div class="full sub">Nesses dias o robô não oferece horários e ninguém marca visita.</div>`,
      "Bloquear",
    ),
    (f) => {
      if (f.to < f.from) return toast("A data final vem antes da inicial.");
      if (f.from < nowDate()) return toast("Essa data já passou.");
      const c = state.calendarSettings;
      // Junta com bloqueios que se encostam e tira os que já passaram
      let b = { from: f.from, to: f.to, note: f.note.trim() };
      const keep = [];
      for (const x of (c.blocked || []).filter((x) => (x.to || x.from) >= nowDate()))
        if (x.from <= datePlus(b.to, 1) && datePlus(x.to || x.from, 1) >= b.from && (x.note || "") === b.note)
          b = { ...b, from: x.from < b.from ? x.from : b.from, to: (x.to || x.from) > b.to ? x.to || x.from : b.to };
        else keep.push(x);
      c.blocked = [...keep, b].sort((x, y) => x.from.localeCompare(y.from));
      const clash = state.appointments.filter(
        (a) => a.status !== "Cancelada" && a.status !== "Realizada" && a.date >= f.from && a.date <= f.to,
      );
      save();
      closeModal();
      render();
      toast(
        clash.length
          ? `Dias bloqueados. ${clash.length === 1 ? "Já há 1 visita marcada" : `Já há ${clash.length} visitas marcadas`} nesse período: remarque ou cancele.`
          : "Dias bloqueados.",
      );
    },
  );
}
function blocksPanel() {
  const list = (state.calendarSettings.blocked || []).filter((b) => (b.to || b.from) >= nowDate());
  if (!list.length) return "";
  return `<section class="card panel blocks">${head("Dias bloqueados")}${list
    .map(
      (b) =>
        `<div class="blockrow">${icon("calendar")}<span>${esc(blockText(b))}</span>${btnIcon("close", "unblock:" + blockKey(b), "Desbloquear " + blockText(b))}</div>`,
    )
    .join("")}</section>`;
}
function calendar() {
  const from = datePlus(calDate, -((new Date(calDate + "T12:00:00").getDay() + 6) % 7));
  let dates = Array.from({ length: 7 }, (_, i) => datePlus(from, i));
  let week = calView === "week",
    all = calView === "all",
    list = all
      ? [...state.appointments].sort(byTime)
      : week
        ? state.appointments.filter((a) => a.date === calDate).sort(byTime)
        : upcoming();
  return (
    title(
      "Agenda",
      `${region()} · Agenda interna`,
      button("Horários", "calendarSettings", false, "settings") +
        button("Bloquear dias", "blockDays", false, "close") +
        button("Agendar visita", "newAppointment", true, "calendarPlus"),
    ) +
    `<section class="card panel calendar"><div class="calendarhead"><div class="seg">${[
      ["week", "Semana"],
      ["next", "Agendadas"],
      ["all", "Todas"],
    ]
      .map(
        ([key, name]) =>
          `<button data-action="changeView:${key}" class="${calView === key ? "on" : ""}">${name}</button>`,
      )
      .join("")}</div>
  ${week ? `<div class="actions">${btnIcon("prev", "week:-7", "Semana anterior")}${button("Hoje", "go:calendar")}${btnIcon("chevron", "week:7", "Próxima semana")}<input type="date" value="${calDate}" id="calDate" aria-label="Escolher data"></div>` : ""}</div>
  ${week ? `<div class="days">${dates.map((d) => `<button data-action="day:${d}" class="${d === calDate ? "selected" : ""} ${nowDate() === d ? "today" : ""} ${blockedDay(d) ? "blocked" : ""}"${blockedDay(d) ? ` aria-label="${esc(longDate(d))}, bloqueado"` : ""}><span>${localDate(d, { weekday: "short" }).replace(".", "")}</span><strong>${d.slice(-2)}</strong><i ${state.appointments.some((a) => a.date === d && a.status !== "Cancelada") ? 'class="has"' : ""}></i></button>`).join("")}</div>` : ""}
  ${week && blockedDay(calDate) ? `<div class="blockday">${icon("calendar")}<span><b>Dia bloqueado</b>${esc(blockText(blockedDay(calDate)))}</span>${button("Desbloquear", "unblock:" + blockKey(blockedDay(calDate)))}</div>` : ""}
  ${
    list.length
      ? [...new Set(list.map((a) => a.date))]
          .map(
            (d) =>
              `<h3 class="datelabel">${longDate(d)}</h3>${list
                .filter((a) => a.date === d)
                .map((a) => apptRow(a))
                .join("")}`,
          )
          .join("")
      : week && blockedDay(calDate)
        ? ""
        : empty(
          week ? "Sem visitas em " + shortDate(calDate) + "." : "Nenhuma visita agendada.",
          button("Agendar visita", "newAppointment", false, "plus"),
          "calendar",
        )
  }
  </section>${blocksPanel()}${hint("Abra uma visita para alterar o horário ou confirmar. Com o Google Agenda ligado em Integrações, ela vai para lá sozinha.", "calendar")}`
  );
}
function visit(id) {
  const a = appointment(id),
    p = prop(a.propertyId),
    l = lead(a.leadId),
    cancel = a.status === "Cancelada",
    soon = !cancel && a.status !== "Realizada" && a.date >= nowDate(),
    done = a.status === "Realizada";
  modal(
    p?.title || "Visita a definir",
    `${p ? photo(p, "bigphoto") : ""}<div class="section-head"><h2>${esc(l.name)}</h2>${pill(a.status, a.status === "Confirmada" ? "green" : "")}</div>${facts(
      [
        ["Data", longDate(a.date)],
        ["Início", `${a.time} · ${region()}`],
        ["Duração", a.duration + " min"],
        ["Local", [p?.neighborhood, p?.city].filter(Boolean).join(", ")],
      ],
    )}
  ${!cancel && !done ? `<div class="actions">${button("Conversa", "open:" + l.id, false, "messages")}${GCAL.info?.conta ? "" : sourceLink(googleLink(a), "Copiar para Google Agenda ↗")}${soon ? button("Escrever confirmação", "askVisit:" + id, false, "send") : ""}</div>` : ""}<div class="formactions">${cancel || done ? "" : button("Cancelar visita", "cancelVisit:" + id)}${button(cancel || done ? "Reagendar" : "Alterar", "reschedule:" + id, false, "edit")}${cancel || done ? "" : button(a.status === "Confirmada" ? "Concluir visita" : "Confirmar visita", "confirmVisit:" + id, true, "check")}</div>`,
  );
}
function newAppointment(leadId, propertyId, id) {
  if (!state.leads.length) return editLead();
  const source = appointment(id),
    old = source?.status === "Realizada" ? null : source, // visita feita fica no histórico
    minDate = nowDate();
  if (source && !old) [leadId, propertyId, id] = [source.leadId, source.propertyId, undefined];
  const wanted = old?.date || (page === "calendar" && calView === "week" ? calDate : minDate);
  const date = wanted < minDate ? minDate : wanted,
    pid = old?.propertyId || propertyId || lead(leadId)?.memory?.propertyId;
  const c = state.calendarSettings,
    free = c.hours.find(
      (h) => slotFree(date, h, c.duration, id) && (date !== nowDate() || h > stamp()),
    );
  modal(
    old ? "Alterar visita" : "Agendar visita",
    form(
      formPick(
        "leadId",
        "Cliente",
        state.leads.map((l) => [l.id, l.name]),
        old?.leadId || leadId,
      ) +
        formPick(
          "propertyId",
          "Imóvel",
          [
            ["", "A confirmar"],
            ...state.properties.map((p) => [p.id, p.title + (!isCurrent(p) ? " · conferir" : "")]),
          ],
          pid,
        ) +
        field("Data", "date", date, "date", "required") +
        field("Horário", "time", old?.time || free || "09:00", "time", "required") +
        field(
          "Duração (min)",
          "duration",
          old?.duration || c.duration,
          "number",
          "required min=15 max=180",
        ) +
        selectField("Status", "status", ["A confirmar", "Confirmada"], old?.status === "Confirmada" ? "Confirmada" : "A confirmar") +
        `<div class="full sub">${region()} · Os conflitos são verificados na agenda interna.</div>`,
      "Salvar visita",
    ),
    (f) => {
      if (f.date < nowDate() || (f.date === nowDate() && f.time <= stamp()))
        return toast("Essa data ou horário já passou.");
      if (blockedDay(f.date) && f.date !== old?.date)
        return toast(`Esse dia está bloqueado (${blockText(blockedDay(f.date))}). Desbloqueie na agenda para marcar.`);
      if (!slotFree(f.date, f.time, +f.duration, id))
        return toast("Esse horário coincide com outra visita. Escolha um intervalo livre.");
      if (f.status === "Confirmada" && !f.propertyId)
        return toast("Escolha o imóvel antes de confirmar.");
      if (f.status === "Confirmada" && f.propertyId && !isCurrent(prop(f.propertyId)))
        return toast("Confira a disponibilidade do imóvel antes de confirmar.");
      let row = { ...f, id: id || uid(), duration: +f.duration, broker: "Rodrigo Amaral" };
      if (old) Object.assign(old, row);
      else state.appointments.push(row);
      let l = lead(f.leadId);
      if (stages.indexOf(l.stage) < 3) l.stage = stages[3];
      if (f.propertyId) memory(l).propertyId = f.propertyId;
      memory(l).slots = [];
      calDate = f.date;
      calView = "week";
      save();
      closeModal();
      render();
      toast("Visita salva na agenda interna.");
    },
  );
}

// Conversations
const FINANCE = {
  fin_nome: "Nome completo",
  fin_cpf: "CPF",
  fin_nascimento: "Nascimento",
  fin_telefone: "Telefone",
  fin_estado_civil: "Estado civil",
  fin_dependentes: "Dependentes",
  fin_renda: "Renda mensal",
  fin_tipo_renda: "Tipo de renda",
  fin_compor: "Mais alguém na renda",
  fin_fgts: "3 anos de FGTS",
  fin_fgts_saldo: "Saldo de FGTS",
  fin_entrada: "Entrada",
  fin_valor: "Valor do imóvel",
  fin_cidade: "Cidade do imóvel",
  fin_categoria: "Categoria",
  fin_beneficio: "Já teve financiamento ou subsídio",
  fin_imovel_cidade: "Já tem imóvel na cidade",
  fin_restricao: "Restrição no nome",
  fin_conta_caixa: "Conta na Caixa",
};
const cpfText = (v) => String(v).replace(/\D/g, "").replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4") || String(v);
const financeText = (k, v) =>
  k === "fin_cpf" ? cpfText(v) : /renda$|entrada|valor|saldo/.test(k) && /^\d+$/.test(v) ? money(+v) : String(v);
function financeContent(l) {
  const rows = Object.entries(FINANCE).filter(([k]) => l.finance?.[k]);
  if (!rows.length) return "";
  return `<div class="finance">${head("Dados da simulação", btnIcon("edit", "editFinance:" + l.id, "Editar dados da simulação"))}
  <dl>${rows
    .map(([k, label]) => {
      const text = financeText(k, l.finance[k]);
      return `<div><dt>${label}</dt><dd>${k === "fin_cpf" ? `<button type="button" class="reveal" data-action="showCpf:${l.id}" aria-label="Mostrar CPF">•••.•••.•••-${esc(text.slice(-2))} <u>ver</u></button>` : esc(text)}</dd></div>`;
    })
    .join("")}</dl>${button("Copiar para a simulação", "copyFinance:" + l.id, false, "link")}</div>`;
}
function editFinance(id) {
  const l = lead(id);
  modal(
    "Dados da simulação",
    form(
      Object.entries(FINANCE)
        .map(([k, label]) => field(label, k, l.finance?.[k] || "", "text", 'maxlength="120"', k === "fin_nome"))
        .join(""),
    ),
    async (f) => {
      const row = Object.fromEntries(Object.keys(FINANCE).map((k) => [k, f[k].trim()]));
      for (const k of ["fin_cpf", "fin_renda", "fin_entrada", "fin_valor", "fin_fgts_saldo"])
        if (/^(R\$)?[\d.,\s-]+$/.test(row[k])) row[k] = row[k].replace(/,\d{1,2}$/, "").replace(/\D/g, "");
      await cloud.saveFinance(l, row);
      closeModal();
      render();
      toast("Dados salvos.");
    },
  );
}
// "Campo: valor", um por linha
const extraText = (extra) => Object.entries(extra || {}).map(([k, v]) => `${k}: ${v}`).join("\n");
const extraFrom = (text) =>
  Object.fromEntries(
    text
      .split("\n")
      .map((x) => x.match(/^\s*([^:]{1,40}?)\s*:\s*(.{1,200}?)\s*$/))
      .filter(Boolean)
      .map(([, k, v]) => [k, v]),
  );
// Outra ficha que parece da mesma pessoa. Com nome igual e telefone, e-mail ou CPF iguais, o banco já junta sozinho.
const plainName = (v) => norm(v).replace(/[^a-z ]/g, " ").trim().replace(/\s+/g, " ");
function twinOf(l) {
  if (!real) return null;
  const fone = phoneKey(l.phone), nome = plainName(l.name), cpf = String(l.finance?.fin_cpf || "").replace(/\D/g, "");
  return state.leads.find(
    (x) =>
      x.id !== l.id &&
      !(l.notSame || []).includes(x.id) &&
      !(x.notSame || []).includes(l.id) &&
      ((fone && phoneKey(x.phone) === fone) ||
        (l.email && norm(x.email) === norm(l.email)) ||
        (cpf && String(x.finance?.fin_cpf || "").replace(/\D/g, "") === cpf) ||
        (nome.includes(" ") && plainName(x.name) === nome)),
  );
}
function twinCard(l) {
  const x = twinOf(l);
  return x
    ? `<div class="botsummary twin"><b>${icon("users")}Pode ser a mesma pessoa</b><p>${esc(x.name)}${x.phone ? `, ${esc(x.phone)}` : ""} · ${leadChannels(x).map((c) => channels[c]).join(", ")}</p><p>${link("Unir cadastros", `askJoin:${l.id}:${x.id}`, "")} ${link("São pessoas diferentes", `notSame:${l.id}:${x.id}`, "")}</p></div>`
    : "";
}
function askJoin(id, other) {
  const l = lead(id), x = lead(other);
  if (!l || !x) return;
  modal(
    "Unir cadastros?",
    `<p>As conversas, visitas e anotações de <b>${esc(x.name)}</b> passam para a ficha de <b>${esc(l.name)}</b>. Onde as duas tiverem informações diferentes, vale a de ${esc(l.name)}.</p><div class="formactions">${button("Voltar", "closeModal")}${button("Unir", `joinNow:${id}:${other}`, true)}</div>`,
  );
}
async function joinNow(id, other) {
  try {
    await cloud.join(id, other);
  } catch (e) {
    return toast(e.message);
  }
  if (selected === other) selected = id;
  closeModal();
  render();
  toast("Cadastros unidos.");
}
function detailsContent(l) {
  const m = memory(l),
    wanted = prop(m.propertyId),
    suggestions = selectMatches(l).slice(0, 3);
  return `<div class="detailhead">${head("Ficha do cliente", btnIcon("edit", "editLead:" + l.id, "Editar ficha"))}
  ${twinCard(l)}${stageMenu(l)}${facts([
    ["Objetivo", l.intent],
    ["Finalidade", m.purpose],
    ["Orçamento", l.budget && money(l.budget)],
    ["Cidade", l.city],
    ["Bairro", m.neighborhood],
    ["Tipo", m.type],
    ["Quartos", l.beds],
    ["Pagamento", m.payment],
    ["Entrada", +(m.entry || l.finance?.fin_entrada) > 0 && money(+(m.entry || l.finance.fin_entrada))],
    ["Preferências", m.preferences],
    ["Imóvel de interesse", wanted && `${wanted.code ? wanted.code + " - " : ""}${wanted.title}`],
    ...Object.entries(l.extra || {}),
    ["Telefone", l.phone],
    ["E-mail", l.email],
    ["Origem", channels[l.channel]],
    ["Follow-up", l.consent],
  ])}${sourceLink(m.originUrl, "Anúncio de origem ↗")}${real && l.chatId ? `<p class="sub reread">${link("Atualizar pela conversa", "readClient:" + l.id, "spark")}</p>` : ""}
  ${financeContent(l)}
  <div class="actions">${page === "inbox" ? "" : button("Conversar", "open:" + l.id, true, "messages")}${button("Agendar visita", "newAppointment:" + l.id, page === "inbox", "calendarPlus")}</div>
  ${suggestions.length ? `<h3>Imóveis compatíveis</h3>${suggestions.map((p) => `<button class="suggest" data-action="property:${p.id}">${photo(p)}<span class="rowcontent"><b>${esc(p.title)}</b><small>${pPrice(p)}</small></span></button>`).join("")}` : ""}</div>`;
}
function threadBody(l) {
  const channel = lastChannel(l),
    on = l.ai && state.aiEnabled && l.consent !== "Não deseja",
    robot = real ? "Robô" : "LIA",
    canToggle = real ? !!l.chatId && l.chatStatus !== "encerrada" : state.aiEnabled;
  let day = "";
  const separator = (m) => {
    const d = msgDay(m);
    if (!d || d === day) return "";
    day = d;
    return `<p class="daysep">${dayLabel(d)}</p>`;
  };
  return `<div class="chathead">${btnIcon("back", "backChat", "Voltar", "chatback")}${avatar(l)}<button class="rowcontent" data-action="brief:${l.id}"><b>${esc(l.name)}</b><small>${leadChannels(
    l,
  )
    .map((c) => channels[c])
    .join(
      " · ",
    )}</small></button>${btnIcon("brief", "brief:" + l.id, "Ficha do cliente", "briefbtn")}${btnIcon("calendarPlus", "newAppointment:" + l.id, "Agendar visita")}</div>
  <div class="chatmode"><span>${icon(on ? "spark" : "hand")}${on ? (real ? "Robô respondendo" : "LIA ativa") : "Atendimento manual"}${real ? "" : " · Demo"}</span>${canToggle && l.consent !== "Não deseja" ? link(on ? "Assumir conversa" : real ? "Devolver ao robô" : "Ativar LIA", "toggleLeadAI:" + l.id, "") : ""}${real && l.chatChannel === "instagram" && l.instaUser ? `<a class="textbtn" href="https://ig.me/m/${encodeURIComponent(l.instaUser)}" target="_blank" rel="noopener">Abrir no Instagram ↗</a>` : ""}${pending(l) && !on ? link("Marcar resolvida", "resolve:" + l.id, "check") : ""}</div>
  ${real && l.summary?.text && !on ? `<div class="botsummary"><b>${icon("spark")}${esc(l.summary.reason || "Resumo do robô")}${l.summary.mood && l.summary.mood !== "tranquilo" ? " · cliente " + esc(l.summary.mood) : ""}</b><p>${esc(l.summary.text)}</p></div>` : ""}
  <div class="history">${l.messages.map((msg) => `${separator(msg)}<article class="bubble ${msg.from === "client" ? "in" : msg.from === "lia" ? "lia" : ""}"><small>${chanIcon(msg.channel)}${msg.from === "client" ? esc(l.name.split(" ")[0]) : msg.from === "lia" ? robot : "Você"} · ${esc(channels[msg.channel])}${msg.note ? " · registro" : ""}</small><p>${esc(msg.text).replace(/\*([^*\n]+)\*/g, "<b>$1</b>")}</p>${msg.media && msg.media !== "location" ? link("Abrir arquivo", "media:" + msg.id, "eye") : ""}${msg.failed ? `<p class="failed">Não entregue: ${esc(msg.failed)}</p>` : ""}<time>${esc(msg.time)}${{ entregue: " ✓✓", lida: " ✓✓ lida", enviada: " ✓" }[msg.delivery] || ""}</time>${msg.reaction ? `<span class="reaction" role="img" aria-label="Reagiu com ${esc(msg.reaction)}">${esc(msg.reaction)}</span>` : ""}</article>`).join("") || empty("Este cliente ainda não tem mensagens.", button(real ? "Registrar contato" : "Simular entrada", "newIncoming:" + l.id))}</div>
  <form class="composer" id="composer"><div class="composebar"><div class="seg">${[
    ["agent", "Responder"],
    ["client", real ? "Registrar recebida" : "Simular cliente"],
  ]
    .map(
      ([k, v]) =>
        `<button type="button" class="${(simulate ? k === "client" : k === "agent") ? "on" : ""}" data-action="compose:${k}">${v}</button>`,
    )
    .join("")}</div>
  ${select(
    "sendChannel",
    "Canal",
    (simulate || real ? Object.keys(channels) : leadChannels(l)).map((c) => [c, channels[c]]),
    drafts.get(draftId())?.channel || channel,
  )}</div>
  <div class="writebox">${!simulate ? btnIcon("home", "suggest:" + l.id, "Inserir imóvel no rascunho") : ""}<textarea rows="2" id="messageText" maxlength="3000" required aria-label="Mensagem" placeholder="${simulate ? (real ? "Cole o que o cliente escreveu..." : "Escreva como cliente...") : "Escreva sua resposta..."}">${esc(drafts.get(draftId())?.text || "")}</textarea><button type="submit" title="${real ? "Enviar" : "Registrar mensagem simulada"}" aria-label="${real ? "Enviar" : "Registrar mensagem simulada"}" class="send">${icon("send")}</button></div><small id="route">${esc(real ? (simulate ? "Fica no histórico e atualiza a ficha. Nada é enviado." : routeHint(l, drafts.get(draftId())?.channel || channel)) : "Simulação local · Sem envio externo")}</small></form>`;
}
// Caminho de saída no modo real: API do robô, WhatsApp do aparelho ou só registro.
const route = (l, ch) =>
  cloud.canSend(l, ch) ? "api" : ch === "whatsapp" && waLink(l.phone) ? "app" : "note";
const routeHint = (l, ch) =>
  ({
    api: ch === "instagram" ? "Envia agora pelo Direct do Instagram." : "Envia agora pelo número do robô.",
    app: "Abre o seu WhatsApp com o texto pronto e registra aqui.",
    note:
      ch === "whatsapp"
        ? "Cliente sem telefone: o texto será copiado e registrado aqui."
        : `Copia o texto para você colar no ${channels[ch]} e registra aqui.`,
  })[route(l, ch)];
async function deliver(l, text, ch) {
  const way = route(l, ch);
  if (way === "api") {
    await cloud.send(l, text, ch);
    if (ch === l.chatChannel) {
      l.ai = false;
      l.handoff = false;
      l.chatStatus = "humano";
    }
    return;
  }
  if (way === "app") window.open(waLink(l.phone, text), "_blank", "noopener");
  else navigator.clipboard?.writeText(text).catch(() => {});
  if (l.ai && l.chatId) await cloud.setBot(l, false);
  l.messages.push(message("human", text, ch, { note: true }));
  l.channels = [...new Set([...leadChannels(l), ch])];
  l.handoff = false;
  l.updated = Date.now();
  save();
}
const draftId = () => selected + (simulate ? "-client" : "-human");
function inbox() {
  const list = recent().filter(
    (l) =>
      (filter === "all" || (filter === "pending" && pending(l)) || leadChannels(l).includes(filter)) &&
      inList(query, l.name, l.phone, l.city, ...l.messages.map((m) => m.text)),
  );
  let l = list.find((x) => x.id === selected) || list[0];
  if (l && selected !== l.id) {
    selected = l.id;
    simulate = false;
  }
  return `<div class="inbox card ${mobileChat && l ? "inChat" : ""}"><section class="threads">${head("Conversas", btnIcon("plus", "newIncoming", real ? "Registrar contato" : "Simular entrada", "addthread"))}${searchBox("inboxSearch", "Buscar conversa...", query)}${select("filter", "Filtrar conversas", [["all", "Todos os canais"], ["pending", "Aguardando resposta"], ...Object.entries(channels)], filter)}
  <div class="threadlist">${list.map((l) => convoRow(l, true)).join("") || empty("Sem conversas neste filtro.", button("Limpar filtros", "go:inbox"), "search")}</div>${button(real ? "Registrar contato" : "Simular entrada", "newIncoming", false, "messages")}</section>
  <section class="conversation">${l ? threadBody(l) : empty("Selecione uma conversa.", "", "messages")}</section><aside class="details">${l ? detailsContent(l) : ""}</aside></div>`;
}
function linkSentProperty(l, text, draft) {
  const attached = prop(drafts.get(draft)?.propertyId);
  if (attached && text.includes(listingText(attached))) {
    let m = memory(l);
    m.presented = [...new Set([...m.presented, attached.id])];
    m.propertyId = attached.id;
    m.offeredPrices ??= {};
    m.offeredPrices[attached.id] = attached.price;
    if (stages.indexOf(l.stage) < 2) l.stage = stages[2];
  }
}
let sending = false;
async function send(e) {
  e.preventDefault();
  if (sending) return;
  const l = lead(selected),
    text = $("#messageText").value.trim(),
    channel = $("#sendChannel").value;
  if (!text) return toast("Escreva uma mensagem.");
  if (real) {
    const draft = draftId();
    sending = true;
    $("#composer .send").disabled = true;
    try {
      if (simulate) receiveNote(l, text, channel);
      else {
        await deliver(l, text, channel);
        linkSentProperty(l, text, draft);
        save();
      }
      drafts.delete(draft);
    } catch (error) {
      toast(error.message);
    }
    sending = false;
    render();
    return $("#messageText")?.focus({ preventScroll: true });
  }
  if (simulate) receive(l, text, channel);
  else {
    l.messages.push(message("human", text, channel, { simulated: true }));
    l.updated = Date.now();
    l.ai = false;
    l.handoff = false;
    linkSentProperty(l, text, draftId());
    save();
  }
  drafts.delete(draftId());
  filter = "all";
  query = "";
  render();
  $("#messageText").focus({ preventScroll: true });
}
function suggest(id) {
  const matches = selectMatches(lead(id)),
    rest = state.properties.filter((p) => isCurrent(p) && !matches.includes(p));
  const item = (p) =>
    `<button class="suggest" data-action="insert:${p.id}">${photo(p)}<span class="rowcontent"><b>${esc(p.title)}</b><small>${esc(p.city)} · ${pPrice(p)}</small></span>${icon("plus")}</button>`;
  modal(
    "Inserir no rascunho",
    `<p class="sub">Revise a mensagem antes de enviar.</p>${matches.length ? "<h3>Compatíveis com a busca</h3>" + matches.map(item).join("") : ""}${rest.length ? "<h3>Outros disponíveis</h3>" + rest.map(item).join("") : ""}${rest.length + matches.length ? "" : empty("Sem imóveis verificados.")}`,
  );
}
function followups() {
  const q = followupQueue(),
    visible = q.filter(
      (r) =>
        followFilter === "all" ||
        (followFilter === "due" ? r.date <= nowDate() : r.l.consent === "Autorizado"),
    );
  return (
    title(
      "Follow-ups",
      `Retornos após ${state.followupDays.join(", ")} dias da última mensagem.`,
      button("Ajustar intervalos", "followupSettings", false, "settings"),
    ) +
    `<section class="card panel">${head(
      "Próximos retornos",
      select(
        "followFilter",
        "Filtrar retornos",
        [
          ["all", "Todos"],
          ["due", "Até hoje"],
          ["allowed", "Autorizados"],
        ],
        followFilter,
      ),
    )}${visible.map(({ l, date, day }) => `<div class="followrow"><button class="person" data-action="open:${l.id}">${avatar(l, true)}<span class="rowcontent"><b>${esc(l.name)}</b><small>${esc(l.intent)} · ${esc(l.city || "Sem cidade")}</small></span></button><span>D+${day} · ${shortDate(date)}</span>${pill(l.consent === "Autorizado" ? "Autorizado" : "Sem permissão", l.consent === "Autorizado" ? "green" : "")} ${l.consent === "Autorizado" ? button("Revisar mensagem", "draftFollowup:" + l.id, false, "edit") : button("Ver ficha", "editLead:" + l.id, false, "brief")}</div>`).join("") || empty("Não há retornos neste filtro.")}</section>${hint("Apenas contatos autorizados recebem sugestões de rascunho. Uma recusa encerra os retornos. " + (real ? "Você revisa cada mensagem antes de enviar." : "Nenhuma mensagem é enviada externamente."))}`
  );
}

channelDetails.ai = [
  "Modelo de IA",
  "Gerar respostas com os dados aprovados do atendimento.",
  [
    "Conectar um modelo no servidor e proteger a chave da API.",
    "Restringir consultas à ficha do cliente e aos anúncios verificados.",
    "Testar o encaminhamento ao corretor e a interrupção dos retornos.",
  ],
];
function integrations() {
  const connected = real && cloud.channel;
  if (real)
    return (
      title("Integrações", "O que está ligado ao seu CRM.") +
      `<div class="two"><article class="card panel provider"><div class="section-head">${chanIcon("whatsapp")}${pill(connected ? "Conectado" : "Pendente", connected ? "green" : "amber")}</div><h2>WhatsApp</h2><p>${connected ? `Robô no número ${esc(connected.numero_exibicao || connected.nome || "cadastrado")}. As conversas chegam aqui sozinhas.` : "Conecte o número em Ajustes, no Cotidiana Atende. Até lá, as respostas abrem no seu WhatsApp com o texto pronto."}</p><div class="actions">${sourceLink(ATENDE, "Abrir Cotidiana Atende ↗")}</div></article>
  ${instaCard()}
  ${adsCard()}
  ${googleCard()}
  <article class="card panel provider"><div class="section-head">${chanIcon("facebook")}${pill("Registro manual")}</div><h2>Facebook e e-mail</h2><p>Use “Registrar contato” e cole a mensagem do cliente. O CRM preenche a ficha com cidade, valor, quartos e tipo.</p><div class="actions">${button("Registrar contato", "newIncoming", false, "messages")}</div></article></div>`
    );
  return (
    title("Integrações", "Confira o que falta para ativar cada serviço.") +
    hint(
      "Ambiente de demonstração. Use dados fictícios e guarde as credenciais fora do CRM.",
      "shield",
    ) +
    `<div class="grid3">${Object.entries(channelDetails)
      .map(
        ([key, [name, desc]]) =>
          `<article class="card panel provider"><div class="section-head">${channels[key] ? chanIcon(key) : icon(key === "ai" ? "spark" : "calendar")}${pill("Pendente")}</div><h2>${name}</h2><p>${desc}</p>${link("Ver requisitos", "connect:" + key)}</article>`,
      )
      .join("")}</div>`
  );
}
const ROLES = "https://developers.facebook.com/apps/1748894209909637/roles/roles/";
const USE_CASES = "https://developers.facebook.com/apps/1748894209909637/use_cases/";
// ---------------------------------------------------------------- tráfego pago
const ADS = { info: null, error: "", token: "", busy: false, loading: false };
const ADS_MANAGER = "https://adsmanager.facebook.com/adsmanager/manage/campaigns";
const SYSTEM_USERS = "https://business.facebook.com/settings/system-users";
async function loadAds() {
  if (ADS.loading) return;
  ADS.loading = true;
  ADS.error = "";
  try {
    ADS.info = await cloud.ads("situacao");
  } catch (e) {
    ADS.error = e.message;
  }
  ADS.loading = false;
  if (page === "integrations") refresh();
}
const adCost = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const adGoal = { direct: "Direct", whatsapp: "WhatsApp", site: "Página do imóvel" };
function adRow(a) {
  const p = prop(a.imovel_id),
    r = a.resumo || {},
    site = r.destino === "site",
    result = (x) => (site ? `${x.cliques} ${x.cliques === 1 ? "clique" : "cliques"}` : `${x.conversas} ${x.conversas === 1 ? "conversa" : "conversas"}`),
    res = a.gasto
      ? `${adCost(a.gasto)} gastos · ${a.alcance.toLocaleString("pt-BR")} pessoas · ${result(a)}`
      : `${adCost(r.diaria || 0)} por dia · ${r.dias} ${r.dias === 1 ? "dia" : "dias"} · ${adGoal[r.destino] || ""}`,
    au = a.auditoria,
    running = a.situacao === "No ar",
    crm = au?.crm;
  return `<div class="adrow"><div><b>${esc(p ? `${p.code ? p.code + " · " : ""}${p.title}` : "Imóvel removido")}</b><span class="sub">${esc(res)}</span></div>${a.situacao ? pill(a.situacao, { "No ar": "green", "Em análise": "amber", Pausado: "" }[a.situacao] ?? "red") : ""}
  ${a.versoes?.length > 1 && a.gasto ? `<ul class="advers">${a.versoes.map((v) => `<li><b>Versão ${esc(v.nome)}</b> ${adCost(v.gasto)} · ${result(v)}${v.situacao === "Pausado" && running ? " · pausada" : ""}</li>`).join("")}</ul>` : ""}
  ${au ? `<div class="adaudit"><p><b>Auditoria:</b> ${esc(au.nota)}${crm?.contatos ? ` No CRM: ${crm.contatos} ${crm.contatos === 1 ? "contato" : "contatos"}, ${crm.qualificados} ${crm.qualificados === 1 ? "avançou" : "avançaram"} e ${crm.visitas} ${crm.visitas === 1 ? "marcou" : "marcaram"} visita.` : ""}</p>${(au.sugestoes || [])
    .map((x) => `<div class="adtip"><p>${esc(x.texto)}</p>${x.novo ? `<blockquote class="adnew">${esc(x.novo)}</blockquote>` : ""}${x.tipo === "dica" || !running ? "" : button({ nova_versao: "Testar este texto", pausar_versao: "Pausar a versão" }[x.tipo] || "Pausar anúncio", `adApply:${a.id}:${x.tipo}`, true)}</div>`)
    .join("")}${(au.feitas || []).length ? `<details><summary>Ajustes feitos (${au.feitas.length})</summary>${au.feitas.map((x) => `<p>${new Date(x.em).toLocaleDateString("pt-BR")}: ${esc(x.texto)}</p>${x.novo ? `<blockquote class="adnew">${esc(x.novo)}</blockquote>` : ""}`).join("")}</details>` : ""}</div>` : ""}
  <div class="adbtns">${a.situacao === "Pausado" ? button("Colocar no ar", "adOn:" + a.id, true) : ["No ar", "Em análise"].includes(a.situacao) ? button("Pausar", "adOff:" + a.id) : ""}${sourceLink(a.link, "Detalhes ↗")}</div></div>`;
}
const adsWarning = () =>
  `<div class="adwarn">${hint(ADS.info.aviso, "warning")}${sourceLink("https://business.facebook.com/billing_hub/accounts/details?asset_id=" + ADS.info.conta.conta_id, "Abrir Cobrança da Meta ↗")}</div>`;
/** Última etapa: confirma o gasto e coloca no ar, sem abrir o Gerenciador. */
function adLaunch(a, sent = false) {
  const r = a.resumo,
    p = prop(a.imovel_id);
  modal(
    sent ? "Anúncio pronto" : "Colocar no ar?",
    `<form>${sent ? "<p>O anúncio já está na sua conta da Meta, pausado.</p>" : `<p><b>${esc(p?.title || "Anúncio")}</b></p>`}
    ${ADS.info?.aviso ? adsWarning() : ""}
    <p class="paidtotal">${
      a.fim
        ? `Volta a gastar <b>${adCost(r.diaria)} por dia</b>, até ${new Date(a.fim).toLocaleDateString("pt-BR")}.`
        : `Ao colocar no ar, a Meta cobra <b>${adCost(r.diaria)} por dia</b> durante ${r.dias} ${r.dias === 1 ? "dia" : "dias"}: <b>até ${adCost(r.diaria * r.dias)}</b> no total, da sua conta de anúncios. Impostos podem ser somados.`
    }</p>
    <p class="sub">A Meta analisa o anúncio antes de mostrar, normalmente em até 24 horas. Você pode pausar quando quiser em Integrações.</p>
    <div class="formactions">${button(sent ? "Deixar pausado" : "Voltar", "closeModal")}<button class="btn primary" type="submit">Colocar no ar</button></div></form>`,
    async () => {
      const submit = $('#modal [type="submit"]');
      submit.textContent = "Colocando no ar...";
      try {
        await cloud.ads("ligar", { id: a.id });
      } catch (e) {
        submit.textContent = "Colocar no ar";
        throw e;
      }
      closeModal();
      toast("Anúncio enviado para o ar. Agora a Meta analisa.");
      loadAds();
    },
  );
}
// Google Agenda: as visitas vão sozinhas. A chave fica no Supabase; aqui só o e-mail da agenda
const GCAL = { info: null, error: "", mail: "", busy: false, loading: false };
async function loadGoogle() {
  if (GCAL.loading) return;
  GCAL.loading = true;
  try {
    GCAL.info = await cloud.calendar("situacao");
    GCAL.error = "";
  } catch (e) {
    GCAL.error = e.message;
  }
  GCAL.loading = false;
  if (page === "integrations") refresh();
}
function googleCard() {
  const d = GCAL.info,
    c = d?.conta,
    top = (label, cls) =>
      `<article class="card panel provider"><div class="section-head">${icon("calendar")}${pill(label, cls)}</div><h2>Google Agenda</h2>`;
  if (!d)
    return `${top(GCAL.error ? "Sem resposta" : "Carregando", GCAL.error ? "red" : "")}<p>${esc(GCAL.error || "Consultando...")}</p>${GCAL.error ? `<div class="actions">${button("Tentar de novo", "gcalReload")}</div>` : ""}</article>`;
  if (c)
    return `${top(c.erro ? "Com problema" : "Conectado", c.erro ? "red" : "green")}<p>As visitas vão sozinhas para a agenda de ${esc(c.calendario)}, também quando mudam ou são canceladas. O que você alterar no Google não volta para o CRM.</p>${c.erro ? `<p class="sub" role="alert">${esc(c.erro)}</p>` : ""}<div class="actions">${button("Enviar agora", "gcalSync")}${button("Desconectar", "gcalOff")}</div></article>`;
  return `${top("Pendente", "amber")}<p>Ligue uma vez e as visitas passam a aparecer sozinhas no seu Google Agenda.</p>${
    d.email
      ? `<ol class="steps"><li>Copie este e-mail: <b class="breakall">${esc(d.email)}</b> ${button("Copiar e-mail", "gcalCopy")}</li><li>${sourceLink("https://calendar.google.com/calendar/u/0/r/settings", "Abra as configurações da agenda ↗")}, toque no nome da sua agenda e em <b>Compartilhar com pessoas específicas</b>. Adicione o e-mail com a permissão <b>Fazer alterações nos eventos</b></li><li>Escreva abaixo o seu e-mail do Google</li></ol>
  <form id="gcalForm"><div class="field"><label for="gcalMail">Seu e-mail do Google</label><input id="gcalMail" type="email" autocomplete="email" required value="${esc(GCAL.mail)}"></div><p class="sub" role="alert">${esc(GCAL.error)}</p><div class="formactions"><button class="btn primary" type="submit" ${GCAL.busy ? "disabled" : ""}>${GCAL.busy ? "Conectando..." : "Conectar"}</button></div></form>`
      : `<ol class="steps"><li>${sourceLink("https://console.cloud.google.com/projectcreate", "Crie um projeto no Google Cloud ↗")}</li><li>${sourceLink("https://console.cloud.google.com/apis/library/calendar-json.googleapis.com", "Ative a API do Google Agenda ↗")}</li><li>${sourceLink("https://console.cloud.google.com/iam-admin/serviceaccounts", "Crie uma conta de serviço ↗")} e, nela, uma chave do tipo JSON</li><li>${sourceLink(SECRETS, "Cole no Supabase ↗")} o conteúdo inteiro do arquivo, com o nome <b>GOOGLE_AGENDA_CHAVE</b></li></ol><div class="actions">${button("Já colei", "gcalReload", true)}</div>`
  }</article>`;
}
async function connectGoogle(e) {
  e.preventDefault();
  const calendario = GCAL.mail.trim();
  if (!calendario || GCAL.busy) return;
  GCAL.busy = true;
  GCAL.error = "";
  refresh();
  try {
    const x = await cloud.calendar("conectar", { calendario });
    toast(x.erro || "Google Agenda ligado. As visitas já foram.");
    await loadGoogle();
  } catch (error) {
    GCAL.error = error.message;
  }
  GCAL.busy = false;
  refresh();
}
function adsCard() {
  const c = ADS.info?.conta,
    sent = ADS.info?.anuncios || [];
  const top = (label, cls) =>
    `<article class="card panel provider"><div class="section-head">${icon("send")}${pill(label, cls)}</div><h2>Anúncios pagos</h2>`;
  if (!ADS.info)
    return `${top(ADS.error ? "Sem resposta" : "Carregando", ADS.error ? "red" : "")}<p>${esc(ADS.error || "Consultando a conta de anúncios...")}</p>${ADS.error ? `<div class="actions">${button("Tentar de novo", "adsReload")}</div>` : ""}</article>`;
  if (c)
    return `${top(ADS.info.erro ? "Sem acesso" : "Conectado", ADS.info.erro ? "red" : "green")}<p>Conta ${esc(c.conta)}, Página ${esc(c.pagina)} e @${esc(c.instagram)}. Os anúncios chegam pausados: só gastam depois que você toca em Colocar no ar.</p>${ADS.info.aviso && !ADS.info.erro ? adsWarning() : ""}${ADS.info.erro ? `<p class="sub">${esc(ADS.info.erro.mensagem)}</p>` : ""}${sent.length ? `<div class="adlist">${sent.map(adRow).join("")}</div><label class="check adauto"><input type="checkbox" id="adsAuto" ${c.auto ? "checked" : ""}><span>Corrigir sozinho: testa outro texto escrito pela IA quando ninguém chama e pausa o que não rende. Nunca aumenta o gasto, e você é avisado de cada ajuste.</span></label><p class="sub">A auditoria roda a cada 6 horas.</p>` : `<p class="sub">Para enviar o primeiro: Imóveis → abra o imóvel → Criar anúncio → Anunciar pago.</p>`}<div class="actions">${sourceLink(ADS_MANAGER + "?act=" + c.conta_id, "Gerenciador ↗")}${sent.length ? button("Auditar agora", "adsAudit") : button("Atualizar", "adsReload")}${button("Desconectar", "adsOff")}</div></article>`;
  return `${top("Pendente", "amber")}<p>Envie os anúncios dos imóveis direto para o Gerenciador de Anúncios da Meta.</p><ol class="steps"><li>${sourceLink(USE_CASES, "Casos de uso do app ↗")}: adicione “Criar e gerenciar anúncios com a API de Marketing”</li><li>${sourceLink(SYSTEM_USERS, "Usuários do sistema ↗")}: escolha o usuário e, em <b>Atribuir ativos</b>, dê acesso total à conta de anúncios, à Página, ao Instagram e ao app</li><li>Toque em <b>Gerar token</b>, escolha o app, validade <b>Nunca</b> e marque: ads_management, ads_read, business_management, pages_show_list, pages_read_engagement, pages_manage_ads e instagram_basic</li><li>Cole o token aqui</li></ol>
  <form id="adsForm"><div class="field"><label for="adsToken">Token de anúncios</label><input id="adsToken" type="password" autocomplete="off" required value="${esc(ADS.token)}"></div><p class="sub" role="alert">${esc(ADS.error)}</p><div class="formactions"><button class="btn primary" type="submit" ${ADS.busy ? "disabled" : ""}>${ADS.busy ? "Conectando..." : "Conectar"}</button></div></form></article>`;
}
async function connectAds(e, pick = {}) {
  e?.preventDefault();
  const token = ADS.token.trim();
  if (!token || ADS.busy) return;
  ADS.busy = true;
  ADS.error = "";
  refresh();
  try {
    const r = await cloud.ads("conectar", { token, ...pick });
    if (r.escolher) {
      const { contas, paginas, pagina_id } = r.escolher;
      const sel = (label, name, list, val) =>
        `<div class="field full"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}">${list.map((x) => `<option value="${esc(x.id)}" ${x.id === val ? "selected" : ""}>${esc(x.nome)}</option>`).join("")}</select></div>`;
      modal("Qual conta usar?", form(sel("Conta de anúncios", "conta_id", contas) + sel("Página e Instagram", "pagina_id", paginas, pagina_id), "Conectar"), async (f) => {
        ADS.busy = false;
        closeModal();
        await connectAds(null, f);
      });
    } else {
      ADS.token = "";
      toast("Conta de anúncios conectada.");
      await loadAds();
    }
  } catch (error) {
    ADS.error = error.message;
  }
  ADS.busy = false;
  refresh();
}
const REACH = [["0", "Só a cidade"], ["20", "Cidade + 20 km"], ["40", "Cidade + 40 km"], ["80", "Cidade + 80 km"]];
/** Formulário do anúncio pago. art = { blob, formato, legenda, titulo } da tela Criar anúncio. */
async function paidAd(p, art) {
  modal("Anunciar no Instagram", '<p class="sub">Consultando sua conta de anúncios...</p>');
  if (!ADS.info?.conta) await loadAds();
  if (!$modal.open || $("#modalTitle")?.textContent !== "Anunciar no Instagram") return;
  const back = `<button type="button" class="btn" data-action="adMaker:${esc(p.id)}">Voltar</button>`;
  if (!ADS.info?.conta)
    return modal(
      "Anunciar no Instagram",
      `<p>${esc(ADS.error || "Falta conectar a sua conta de anúncios da Meta. É uma vez só.")}</p><div class="formactions">${back}${button("Abrir Integrações", "go:integrations", true)}</div>`,
    );
  let blobB = null;
  const url = URL.createObjectURL(art.blob),
    before = (ADS.info.anuncios || []).filter((a) => a.imovel_id === p.id && !["Apagado", "Arquivado"].includes(a.situacao)).length,
    page_ = propertyLink(p);
  const number = (label, name, val, min, max) => field(label, name, val, "number", `required min="${min}" max="${max}" step="1" inputmode="numeric"`);
  modal(
    "Anunciar no Instagram",
    `<form class="paidform">${ADS.info.aviso ? adsWarning() : ""}${before ? hint(`Este imóvel já tem ${before === 1 ? "1 anúncio enviado" : before + " anúncios enviados"}. Este será mais um.`) : ""}
    <div class="field full"><span class="label">O que anunciar</span>${seg("arte", [["nova", "A arte que criei"], ["post", "Publicação do Instagram"]], "nova")}</div>
    <label class="check newonly"><input type="checkbox" name="duas" checked><span><b>Testar duas versões</b> com a mesma verba, para o CRM descobrir qual rende mais</span></label>
    <div class="paidart"><img src="${url}" alt="Arte do anúncio, versão A"><img id="artB" alt="Arte do anúncio, versão B" hidden><p class="sub">${art.formato === "story" ? "Aparece nos Stories e Reels." : "Aparece no Feed e no Explorar."} Vai só a imagem principal, sem as fotos extras.</p></div>
    <div class="igposts" hidden></div>
    <div class="field full"><span class="label">Ao tocar, a pessoa vai para</span>${seg("destino", [["direct", "Direct"], ["whatsapp", "WhatsApp"], ["site", "Página do imóvel", !page_]], "direct")}<small class="sub" id="goalNote"></small></div>
    <div class="form-grid">${number("Valor por dia (R$)", "diaria", 20, 6, 1000)}${number("Quantos dias", "dias", 7, 1, 60)}
    <div class="field"><label for="f-raio">Região</label><select id="f-raio" name="raio">${REACH.map(([v, t]) => `<option value="${v}">${t.replace("Cidade", p.city || "Cidade").replace("a cidade", p.city || "a cidade")}</option>`).join("")}</select></div>${number("Idade a partir de", "idade_min", 25, 18, 65)}</div>
    <label class="check"><input type="checkbox" name="interesses" checked><span>Mostrar para quem se interessa por imóveis</span></label>
    <div class="field full newonly"><label for="f-legenda">Texto <span class="onlytwo">da versão A</span></label><textarea id="f-legenda" name="legenda" rows="6" maxlength="2200">${esc(art.legenda)}</textarea></div>
    <div class="field full newonly onlytwo"><label for="f-legenda_b">Texto da versão B</label><textarea id="f-legenda_b" name="legenda_b" rows="6" maxlength="2200"></textarea></div>
    <div class="newonly aitext"><button type="button" class="btn" id="adWrite">${icon("spark")}Escrever com IA</button><small class="sub" id="aiNote" role="status"></small></div>
    <p class="paidtotal"></p>
    <div class="formactions">${back}<button type="submit" class="btn primary">Continuar</button></div></form>`,
    async (f) => {
      const submit = $('#modal [type="submit"]'),
        post = f.arte === "post";
      if (post && !f.publicacao_id) return toast("Escolha uma publicação.");
      const two = !post && f.duas === "on";
      if (two && !f.legenda_b.trim()) return toast("Escreva o texto da versão B ou desmarque “Testar duas versões”.");
      submit.textContent = "Preparando na Meta...";
      try {
        const r = await cloud.ads("criar", {
          imovel_id: p.id,
          destino: f.destino,
          diaria: +f.diaria,
          dias: +f.dias,
          raio: +f.raio,
          idade_min: +f.idade_min,
          legenda: f.legenda,
          titulo: art.titulo,
          formato: art.formato,
          interesses: f.interesses === "on",
          ...(post ? { publicacao_id: f.publicacao_id } : { imagem: await toBase64(art.blob) }),
          ...(two ? { legenda_b: f.legenda_b, ...(blobB ? { imagem_b: await toBase64(blobB) } : {}) } : {}),
        });
        loadAds();
        adLaunch({ id: r.id, imovel_id: p.id, resumo: r.resumo, fim: null }, true);
      } finally {
        if (submit.isConnected) submit.textContent = "Continuar";
      }
    },
    "paidmodal",
  );
  const box = $("#modal .paidform"),
    posts = box.querySelector(".igposts");
  art.blobB?.()
    .then((b) => {
      if (!b || !box.isConnected) return;
      blobB = b;
      $("#artB").src = URL.createObjectURL(b);
      update();
    })
    .catch(() => {});
  const write = async () => {
    const bt = $("#adWrite"),
      before = box.legenda.value;
    bt.disabled = true;
    $("#aiNote").textContent = "Escrevendo os textos...";
    try {
      const t = await cloud.ads("textos", { imovel_id: p.id, mostrar_preco: art.preco });
      if (!box.isConnected) return;
      // Não apaga o que a pessoa escreveu enquanto a IA pensava
      if (box.legenda.value === before) box.legenda.value = t.a;
      box.legenda_b.value = t.b;
      $("#aiNote").textContent = "Textos da IA. Confira antes de enviar.";
    } catch (e) {
      if (box.isConnected) $("#aiNote").textContent = e.message;
    }
    bt.disabled = false;
  };
  $("#adWrite").onclick = write;
  const update = () => {
    const f = Object.fromEntries(new FormData(box)),
      post = f.arte === "post",
      total = (+f.diaria || 0) * (+f.dias || 0);
    box.querySelector(".paidart").hidden = post;
    posts.hidden = !post;
    const two = !post && f.duas === "on";
    box.querySelectorAll(".onlytwo").forEach((x) => (x.hidden = !two));
    box.querySelectorAll(".newonly:not(.onlytwo)").forEach((x) => (x.hidden = post));
    $("#artB").hidden = !two || !blobB;
    $("#goalNote").textContent = {
      direct: `A conversa cai no Direct de @${ADS.info.conta.instagram}${botConfig().instagram === true ? ", e o robô responde" : ""}.`,
      whatsapp: "Vai para o número de WhatsApp ligado à sua Página do Facebook.",
      site: "Abre a página do imóvel no seu site.",
    }[f.destino];
    box.querySelector(".paidtotal").innerHTML =
      `Previsão: <b>até ${adCost(total)}</b> em ${+f.dias || 0} ${+f.dias === 1 ? "dia" : "dias"}, cobrados pela Meta na sua conta de anúncios. Impostos podem ser somados.`;
    if (post && !posts.dataset.ok) {
      posts.dataset.ok = 1;
      posts.innerHTML = '<p class="sub">Buscando suas publicações...</p>';
      cloud
        .ads("publicacoes")
        .then(({ publicacoes }) => {
          posts.innerHTML = publicacoes.length
            ? publicacoes
                .map(
                  (x) =>
                    `<label title="${esc(x.legenda)}"><input type="radio" name="publicacao_id" value="${esc(x.id)}">${safeURL(x.imagem) ? `<img src="${esc(safeURL(x.imagem))}" alt="${esc(x.legenda || "Publicação")}" loading="lazy" referrerpolicy="no-referrer">` : `<span>${esc(x.legenda || "Publicação")}</span>`}</label>`,
                )
                .join("")
            : '<p class="sub">Nenhuma publicação encontrada.</p>';
        })
        .catch((e) => {
          delete posts.dataset.ok;
          posts.innerHTML = `<p class="sub">${esc(e.message)}</p>`;
        });
    }
  };
  box.addEventListener("input", update);
  update();
  // Legenda padrão vira texto de anúncio; a que você escreveu fica como está
  if (!art.propria) write();
}
const toBase64 = (blob) =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.split(",")[1]);
    r.onerror = () => no(new Error("Não consegui ler a imagem."));
    r.readAsDataURL(blob);
  });
function instaCard() {
  const c = cloud.insta,
    ok = c && !c.erro,
    // O servidor lê a cada 30 segundos: parado há mais de 5 minutos é sinal de problema
    last = c?.sincronizado_em ? new Date(c.sincronizado_em) : null,
    late = ok && last && Date.now() - last > 5 * 60000,
    at = last?.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const steps = `<ol class="steps"><li>No app do Instagram: <b>Configurações → Mensagens → Ferramentas conectadas</b> e ligue “Permitir acesso às mensagens”</li><li>${sourceLink(ROLES, "Abra as Funções do app ↗")} e adicione sua conta como <b>Testador do Instagram</b></li><li>${sourceLink("https://www.instagram.com/accounts/manage_access/", "Aceite o convite no Instagram ↗")}, em “Convites para testador”</li><li>${sourceLink(USE_CASES, "Volte ao caso de uso do Instagram ↗")}, abra “Gerar tokens de acesso”, adicione a conta e copie o token</li><li>Cole abaixo e toque em Conectar</li></ol>
  <form id="instaForm"><div class="field"><label for="igToken">Token do Instagram</label><input id="igToken" type="password" autocomplete="off" required value="${esc(bot.igToken)}"></div><div class="formactions"><button class="btn primary" type="submit" ${bot.busy ? "disabled" : ""}>${bot.busy ? "Conectando..." : "Conectar"}</button></div></form>`;
  const robot = botConfig().instagram === true;
  return `<article class="card panel provider"><div class="section-head">${chanIcon("instagram")}${pill(late ? "Leitura parada" : ok ? "Conectado" : c ? "Sem acesso" : "Pendente", late ? "amber" : ok ? "green" : c ? "red" : "amber")}</div><h2>Instagram Direct</h2>${
    ok
      ? `<p>As mensagens novas de ${esc(c.numero_exibicao)} entram em Conversas em até 30 segundos, e você responde por aqui.</p>${at ? `<p class="sub">${late ? "As mensagens não são lidas desde" : "Última leitura:"} ${esc(at)}.</p>` : ""}<div class="option"><div><h3>Robô responde no Direct</h3><p>Só para quem escrever pela primeira vez. Quem já conversava com você antes fica com você.</p></div><button role="switch" aria-checked="${robot}" aria-label="Robô responde no Direct" class="switch" data-action="botInsta"></button></div><div class="actions">${button("Desconectar", "instaOff")}</div>`
      : `<p>${c ? "O Instagram parou de aceitar o acesso. Gere um novo token e conecte de novo." : "Receba e responda as mensagens do Direct dentro do CRM."}</p>${steps}`
  }</article>`;
}
async function connectInsta(e, account) {
  e?.preventDefault();
  const token = bot.igToken.trim();
  if (!token || bot.busy) return;
  bot.busy = true;
  refresh();
  try {
    const r = await cloud.connectInsta(token, account);
    if (r.escolher)
      modal(
        "Qual Instagram conectar?",
        `<div class="actions">${r.escolher.map((u) => button("@" + u, "instaPick:" + u)).join("")}</div>`,
      );
    else {
      bot.igToken = "";
      toast(`@${r.usuario} conectado.`);
    }
  } catch (error) {
    toast(error.message);
  }
  bot.busy = false;
  refresh();
}
const ATENDE = "https://cotidiana-atende.netlify.app/";
const SECRETS = "https://supabase.com/dashboard/project/snfncyzisndrvlftiywy/functions/secrets";
const META = "https://developers.facebook.com/apps/1748894209909637/whatsapp-business/wa-dev-console/";
// Tela do robô: situação lida do servidor, edição ainda não salva e conversa de teste
const bot = { info: null, error: "", draft: null, chat: [], typing: false, busy: false, device: null, text: "", token: "", igToken: "" };
const botConfig = () => ({
  ativo: true,
  nome: "LIA",
  corretor: "Rodrigo Amaral",
  conhecimento: "",
  limite_diario: 300,
  retomar: true,
  ...(cloud.company.config?.ia || {}),
  ...(bot.draft || {}),
});
async function loadBot() {
  bot.error = "";
  try {
    bot.info = await cloud.robot("situacao");
    bot.device = await cloud.alertsDevice().catch(() => null);
  } catch (e) {
    bot.error = e.message;
  }
  if (page === "lia") loadLessons();
  if (page === "lia") refresh();
}
function robotStatus() {
  const i = bot.info;
  if (!i)
    return `<section class="card panel">${head("Inteligência artificial")}<p>${esc(bot.error || "Verificando...")}</p>${bot.error ? `<div class="actions">${button("Tentar de novo", "botReload", true)}</div>` : ""}</section>`;
  const on = botConfig().ativo,
    month = nowDate().slice(0, 7),
    use = i.uso.filter((u) => u.dia.startsWith(month)),
    total = (k) => use.reduce((n, u) => n + Number(u[k] || 0), 0),
    // Preço do Claude Haiku 5.5 por milhão de tokens: US$ 0,10 lidos e US$ 0,50 escritos
    cost = /haiku-5-5/.test(i.modelo) ? (total("tokens_entrada") * 0.1 + total("tokens_saida") * 0.5) / 1e6 : null,
    state_ = !i.chave
      ? ["Falta a chave", "amber"]
      : i.chave_aceita === false
        ? ["Chave recusada", "red"]
        : on
          ? ["Ligada", "green"]
          : ["Desligada", "amber"];
  const keySteps =
    !i.chave || i.chave_aceita === false
      ? `<p>${i.chave ? "A chave não foi aceita pela Anthropic. Crie outra e cole no lugar." : "Enquanto a chave não é colada, o robô segue o roteiro de botões."}</p><ol class="steps"><li>${sourceLink("https://platform.claude.com/settings/billing", "Coloque crédito na Anthropic ↗")} (mínimo de US$ 5)</li><li>${sourceLink("https://platform.claude.com/settings/keys", "Crie a chave ↗")} e copie</li><li>${sourceLink(SECRETS, "Cole no Supabase ↗")} com o nome <b>ANTHROPIC_API_KEY</b></li></ol>`
      : "";
  const audio = i.audio
    ? ""
    : `<p>Para ouvir áudios, ${sourceLink("https://console.groq.com/keys", "crie uma chave na Groq ↗")} e ${sourceLink(SECRETS, "cole no Supabase ↗")} com o nome <b>GROQ_API_KEY</b>. Sem ela, o robô pede para o cliente escrever.</p>`;
  return `<section class="card panel">${head("Inteligência artificial", pill(...state_))}${keySteps}${facts([
    ["Texto, fotos e PDF", i.chave && i.chave_aceita !== false ? "Entende" : "Falta a chave"],
    ["Áudio", i.audio ? "Entende" : "Falta a chave"],
    ["Respostas no mês", String(total("respostas"))],
    ...(cost === null ? [] : [["Gasto estimado no mês", "US$ " + cost.toFixed(2).replace(".", ",")]]),
  ])}${audio}<div class="actions">${button("Conferir de novo", "botReload", !i.chave)}</div></section>`;
}
const numberRefused = () => bot.info?.numero?.ok === false;
const numberPill = () =>
  !cloud.channel
    ? pill("Sem número", "amber")
    : numberRefused()
      ? pill("Sem acesso da Meta", "red")
      : testNumber()
        ? pill("Número de teste", "amber")
        : pill("Número ligado", "green");
// Número de teste da Meta só conversa com os poucos telefones cadastrados lá
const testNumber = () =>
  !!cloud.channel && (/^test number$/i.test(cloud.channel.nome || "") || /^\+?1\s*\(?555/.test(cloud.channel.numero_exibicao || ""));
const PHONES = "https://business.facebook.com/latest/whatsapp_manager/phone_numbers";
function numberNotice() {
  if (!testNumber() && cloud.channel) return "";
  return `<div class="info-box">${icon("warning")}<span>${cloud.channel ? "Este é o número de teste da Meta. Ele não atende clientes: só fala com os telefones que você cadastrou lá." : "O robô ainda não tem número de WhatsApp."}</span></div><p>${button("Conectar meu número", "newNumber", true, "phone")}</p>`;
}
function newNumber() {
  modal(
    "Conectar número de WhatsApp",
    `<div class="info-box">${icon("warning")}<span>Use um chip que não esteja em nenhum WhatsApp. Não use o (67) 99313-1112: para entrar aqui, ele teria de sair do aplicativo e você perderia as conversas.</span></div>
    <ol class="steps"><li>${sourceLink(PHONES, "Adicione o número na Meta ↗")} e confirme pelo código do SMS</li><li>${sourceLink(META, "Abra a configuração da API ↗")}, escolha o número novo e copie os dois códigos e o token</li><li>Cole abaixo</li></ol>` +
      form(
        field("Identificação do número de telefone", "phone_number_id", "", "text", 'required inputmode="numeric" autocomplete="off"', true) +
          field("Identificação da conta do WhatsApp Business", "waba_id", "", "text", 'required inputmode="numeric" autocomplete="off"', true) +
          field("Token da Meta", "access_token", "", "password", 'required autocomplete="off"', true) +
          field("Crie um PIN de 6 números e anote", "pin", "", "text", 'required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off"', true) +
          '<p class="sub full">Guarde: a Meta pede esse PIN se você mudar o número de sistema.</p>',
        "Conectar",
      ),
    async (f) => {
      const r = await cloud.connectNumber(f);
      closeModal();
      toast(`Número ${r.canal?.numero_exibicao || ""} conectado ao robô.`);
      await loadBot();
      render();
    },
  );
}
function numberForm() {
  if (!cloud.channel || !numberRefused()) return "";
  return `<p>A Meta parou de aceitar o acesso do número ${esc(cloud.channel.numero_exibicao || "")}. As mensagens chegam, mas nenhuma resposta sai.</p><ol class="steps"><li>${sourceLink(META, "Gere um novo token na Meta ↗")}</li><li>Cole abaixo e toque em Conectar</li></ol>
  <form id="numberForm"><div class="field"><label for="metaToken">Novo token da Meta</label><input id="metaToken" type="password" autocomplete="off" required value="${esc(bot.token)}"></div><div class="formactions"><button class="btn primary" type="submit" ${bot.busy ? "disabled" : ""}>Conectar</button></div></form>`;
}
async function renewNumber(e) {
  e.preventDefault();
  const token = bot.token.trim();
  if (!token || bot.busy) return;
  bot.busy = true;
  refresh();
  try {
    const r = await cloud.renewNumber(token);
    bot.token = "";
    toast(
      r.token_expira_em
        ? `Número conectado até ${new Date(r.token_expira_em).toLocaleDateString("pt-BR")}.`
        : "Número conectado.",
    );
    await loadBot();
  } catch (error) {
    toast(error.message);
  }
  bot.busy = false;
  if (page === "lia") refresh();
}
function robotTest() {
  const ready = bot.info?.chave && bot.info.chave_aceita !== false;
  return `<section class="card panel">${head("Testar conversa", bot.chat.length ? link("Limpar", "botClear", "undo") : "")}<p class="sub">Escreva como se fosse um cliente. Nada é enviado nem gravado.</p>
  <div class="history bottest" id="botHistory">${
    bot.chat
      .map((m) =>
        m.de === "acao"
          ? `<p class="botnote">${icon("check")}${esc(m.texto)}</p>`
          : `<article class="bubble ${m.de === "robo" ? "lia" : "in"}"><p>${esc(m.texto).replace(/\*([^*\n]+)\*/g, "<b>$1</b>")}</p></article>`,
      )
      .join("") || `<p class="botnote">Exemplo: “Como faço pra financiar esse imóvel?”</p>`
  }${bot.typing ? '<p class="botnote" role="status">digitando...</p>' : ""}</div>
  <form id="botTest" class="writebox"><textarea id="botText" rows="2" maxlength="2000" aria-label="Mensagem de teste" placeholder="${ready ? "Escreva como cliente..." : "Disponível depois de colar a chave"}" ${ready ? "" : "disabled"}>${esc(bot.text)}</textarea><button type="submit" class="send" title="Testar" aria-label="Testar" ${ready && !bot.typing ? "" : "disabled"}>${icon("send")}</button></form></section>`;
}
function robotForm() {
  const c = botConfig();
  return `<section class="card panel">${head("Como ele atende")}<div class="option"><div><h3>Responder com inteligência artificial</h3><p>Desligado, o robô volta ao roteiro de botões.</p></div><button role="switch" aria-checked="${c.ativo}" aria-label="Responder com inteligência artificial" class="switch" data-action="botToggle"></button></div>
  <div class="option"><div><h3>Retomar conversas paradas</h3><p>Se o cliente parar de responder, o robô escreve uma vez antes de completar 24 horas, das 8h às 19h30. Depois disso, a Meta não deixa mais ele chamar. Não vale para conversa que você assumiu nem para quem já tem visita marcada.</p></div><button role="switch" aria-checked="${c.retomar}" aria-label="Retomar conversas paradas" class="switch" data-action="botRetomar"></button></div>
  <form id="botForm"><div class="form-grid"><div class="field"><label for="bot-nome">Nome da assistente</label><input id="bot-nome" maxlength="30" value="${esc(c.nome)}"></div><div class="field"><label for="bot-limite">Máximo de respostas por dia</label><input id="bot-limite" type="number" min="10" max="2000" value="${esc(String(c.limite_diario))}"></div>
  <div class="field full"><label for="bot-conhecimento">O que ele precisa saber</label><textarea id="bot-conhecimento" rows="9" maxlength="6000" placeholder="${esc("Bairros e cidades em que você atende\nHorário de atendimento\nDocumentos para alugar e para financiar\nBancos com que trabalha\nSe aceita troca, pets ou fiador")}">${esc(c.conhecimento)}</textarea><small class="sub">Preço, fotos e características ele já lê no seu catálogo.</small></div></div>
  <div class="formactions"><button class="btn primary" type="submit" ${bot.busy ? "disabled" : ""}>Salvar</button></div></form></section>`;
}
function robotAlerts() {
  const on = !!bot.device;
  const body = !cloud.alertsSupported()
    ? "<p>Este navegador não recebe avisos. No Android, abra o CRM no Chrome.</p>"
    : `<p>Receba um aviso quando um cliente pedir você, ficar irritado, marcar visita ou escrever enquanto espera. O número no ícone do app mostra quantos avisos você ainda não abriu.</p><div class="actions">${on ? button("Enviar aviso de teste", "alertsTest", true) + button("Desligar neste aparelho", "alertsOff") : button("Ligar neste aparelho", "alertsOn", true)}</div>`;
  return `<section class="card panel">${head("Avisos no celular", pill(on ? "Ligados" : "Desligados", on ? "green" : "amber"))}${body}</section>`;
}
/** O que o robô tirou das conversas: lições em uso, o que falta o corretor completar e a nota de cada conversa. */
function robotLessons() {
  const d = bot.lessons,
    on = d?.licoes.filter((x) => x.ativa) || [],
    off = d?.licoes.filter((x) => !x.ativa) || [],
    missing = d?.analises.filter((a) => a.faltou?.length) || [],
    who = (a) => state.leads.find((l) => a.contato_id && l.contactIds?.includes(a.contato_id)),
    item = (x) =>
      `<div class="lesson"><p>${esc(x.texto)}</p>${x.motivo ? `<p class="sub">${esc(x.motivo)}</p>` : ""}${button(x.ativa ? "Não usar" : "Voltar a usar", `lessonSet:${x.id}:${x.ativa ? "off" : "on"}`)}</div>`;
  return `<section class="card panel">${head("O que ele aprendeu", on.length ? pill(on.length === 1 ? "1 lição" : on.length + " lições", "green") : "")}
  <p class="sub">Uma hora depois que a conversa para, ele relê o atendimento e melhora o próximo. Ele só aprende jeito de atender: preço, desconto e regras não mudam.</p>
  ${d ? on.map(item).join("") || '<p class="lesson">Nenhuma lição ainda.</p>' : `<p>${esc(bot.lessonsError || "Carregando...")}</p>`}
  ${missing.length ? `<h3 class="lessonhead">Você pode completar</h3>${missing.slice(0, 4).map((a) => `<div class="lesson">${a.faltou.map((t) => `<p>${esc(t)}</p>`).join("")}${who(a) ? link("Ver conversa de " + who(a).name, "open:" + who(a).id, "messages") : ""}</div>`).join("")}` : ""}
  ${d?.analises.length ? `<details class="lessons"><summary>Últimas conversas analisadas</summary>${d.analises.map((a) => `<p><b>${a.nota}/10</b> ${esc(who(a)?.name || "")} ${esc(a.resumo)}</p>`).join("")}</details>` : ""}
  ${off.length ? `<details class="lessons"><summary>Lições desligadas (${off.length})</summary>${off.map(item).join("")}</details>` : ""}
  <div class="actions">${button(bot.learning ? "Analisando..." : "Analisar a última conversa", "lessonNow", !!d && !d.licoes.length)}</div></section>`;
}
async function loadLessons() {
  bot.lessonsError = "";
  try {
    bot.lessons = await cloud.robot("aprendizados");
  } catch (e) {
    bot.lessonsError = e.message;
  }
  if (page === "lia") refresh();
}
async function testBot(e) {
  e.preventDefault();
  const text = $("#botText").value.trim();
  if (!text || bot.typing) return;
  bot.chat.push({ de: "cliente", texto: text });
  bot.text = "";
  bot.typing = true;
  refresh();
  try {
    const r = await cloud.robot("simular", {
      mensagens: bot.chat.filter((m) => m.de !== "acao"),
      ia: botConfig(),
    });
    bot.chat.push(
      ...r.acoes.map((texto) => ({ de: "acao", texto })),
      ...r.textos.map((texto) => ({ de: "robo", texto })),
    );
  } catch (error) {
    bot.chat.pop();
    bot.text = text;
    toast(error.message);
  }
  bot.typing = false;
  if (page === "lia") refresh();
}
async function saveBot(e) {
  e?.preventDefault();
  const draft = bot.draft;
  bot.busy = true;
  try {
    await cloud.saveRobot(botConfig());
    if (bot.draft === draft) bot.draft = null;
    toast("Robô atualizado.");
  } catch (error) {
    toast(error.message);
  }
  bot.busy = false;
  if (["lia", "integrations"].includes(page)) refresh();
}
async function alerts(run, done) {
  try {
    await run();
    if (done) toast(done);
  } catch (e) {
    toast(e.message);
  }
  bot.device = await cloud.alertsDevice().catch(() => null);
  if (page === "lia") refresh();
}
// Abre a conversa indicada por um aviso do celular
function openFromAlert(id) {
  if (!real || !lead(id)) return;
  closeModal();
  go("inbox");
  openThread(id);
}
function lia() {
  if (real) {
    const chats = state.leads.filter((l) => l.chatId),
      waiting = chats.filter((l) => l.handoff).length;
    return (
      title("Robô do WhatsApp", "Conversa com o cliente e passa para você na hora certa.") +
      `<div class="two">${robotStatus()}<section class="card panel">${head("Agora", numberPill())}${numberNotice()}${numberForm()}${facts([
        ["Com o robô", String(chats.filter((l) => l.ai).length)],
        ["Esperando você", String(waiting)],
        ["Com você", String(chats.filter((l) => l.chatStatus === "humano").length)],
      ])}<div class="actions">${button("Ver pendentes", "pending", true, "messages")}${sourceLink(ATENDE, "Número e roteiro fixo ↗")}</div></section></div>
  <div class="two">${robotTest()}${robotForm()}</div><div class="two">${robotLessons()}${robotAlerts()}</div>`
    );
  }
  return (
    title(
      "Assistente LIA",
      "Atendimento simulado com memória por cliente.",
      button("Simular entrada", "newIncoming", true, "messages"),
    ) +
    hint("As respostas usam regras locais. A integração com um modelo de IA está pendente.", "spark") +
    `<div class="two"><section class="card panel">${head("Comportamento")}${[
      ["aiEnabled", "Respostas da LIA", "Responder às mensagens recebidas na simulação."],
      ["autoQualify", "Perfil do cliente", "Extrair e reutilizar informações já fornecidas."],
      ["autoMatch", "Busca de imóveis", "Sugerir anúncios que atendam aos critérios conhecidos."],
    ]
      .map(
        ([key, t, d]) =>
          `<div class="option"><div><h3>${t}</h3><p>${d}</p></div><button role="switch" aria-checked="${state[key]}" aria-label="${t}" class="switch" data-action="switch:${key}"></button></div>`,
      )
      .join("")}</section>
  <section class="card panel"><div class="section-head"><h2>Teste em dois canais</h2>${icon("messages")}</div><p>Simule uma entrada pelo WhatsApp com a mensagem abaixo.</p><blockquote>Quero comprar uma casa em Itapoá, com três quartos, até 600 mil. Vou financiar.</blockquote><p>Depois, escolha o mesmo cliente no Instagram e peça uma visita. A LIA combina as preferências sem repetir a entrevista.</p>${button("Testar agora", "sample", true, "play")}</section></div>`
  );
}
const demoText =
  "Os dados ficam neste navegador. Use informações fictícias. A LIA simula respostas por regras locais, sem envio a clientes. As fontes exigem conferência manual e o Google Agenda recebe cópias que você salvar.";
function settings() {
  if (real)
    return (
      title("Configurações", cloud.company.nome) +
      `<div class="two"><section class="card panel">${head("Preferências")}${[
        ["calendarSettings", "calendar", region(), "Horários e duração das visitas"],
        ["followupSettings", "history", "Follow-ups", state.followupDays.join(", ") + " dias"],
        ["go:integrations", "plug", "Integrações", "WhatsApp, agenda e outros canais"],
      ]
        .map(shortcut)
        .join(
          "",
        )}</section><section class="card panel">${head("Conta e dados")}<p>${esc(cloud.account)}</p><p class="sub">Os dados ficam no seu banco e só aparecem com login.</p><div class="actions">${button("Baixar cópia (JSON)", "export", false, "download")}${button("Sair", "signOut", false, "logout")}</div></section></div>`
    );
  return (
    title("Configurações", "Preferências deste navegador.") +
    `<div class="two"><section class="card panel">${head("Preferências")}${[
      ["calendarSettings", "calendar", region(), "Horários e duração das visitas"],
      ["followupSettings", "history", "Follow-ups", state.followupDays.join(", ") + " dias"],
      ["go:lia", "spark", "Assistente LIA", "Memória e respostas locais"],
      ["go:integrations", "plug", "Integrações", "Requisitos de ativação"],
    ]
      .map(shortcut)
      .join(
        "",
      )}</section><section class="card panel">${head("Dados de demonstração")}<p>${demoText}</p><div class="actions">${button("Exportar dados em JSON", "export", false, "download")}${button("Importar cópia", "import", false, "save")}${button("Restaurar exemplo", "askReset", false, "undo")}</div></section></div>`
  );
}
function shortcut([action, i, t, desc]) {
  return `<button class="shortcut" data-action="${esc(action)}">${icon(i)}<span class="rowcontent"><b>${esc(t)}</b>${desc ? `<small>${esc(desc)}</small>` : ""}</span>${icon("chevron")}</button>`;
}
const quick = [
  ["newLead", "userPlus", "Novo cliente"],
  ["newIncoming", "messages", "Simular entrada"],
  ["newAppointment", "calendarPlus", "Agendar visita"],
  ["newProperty", "home", "Novo imóvel"],
  ["importProperty", "link", "Importar imóvel por print ou link"],
];
const quickList = () =>
  quick.map((q) => shortcut(real && q[0] === "newIncoming" ? [q[0], q[1], "Registrar contato"] : q)).join("");
function results(q = "") {
  if (!q.trim()) return quickList();
  const hits = [
    ...state.leads
      .filter((l) => inList(q, l.name, l.city, l.phone, l.email, ...l.messages.map((m) => m.text)))
      .map((l) => ["open:" + l.id, "messages", l.name, [l.city, l.intent].filter(Boolean).join(" · ")]),
    ...state.properties
      .filter((p) => inList(q, p.title, p.city, p.neighborhood, p.type, p.notes))
      .map((p) => ["property:" + p.id, "home", p.title, pPrice(p)]),
    ...state.sources
      .filter((s) => inList(q, s.name))
      .map((s) => ["go:sources", "globe", s.name, "Fontes de imóveis"]),
    ...nav.filter((n) => inList(q, n[2])).map((n) => ["go:" + n[0], n[1], n[2]]),
    ...quick.filter((n) => inList(q, n[2])),
  ];
  return (
    hits.map(shortcut).join("") || empty("Nenhum resultado. Tente outro nome ou bairro.", "", "search")
  );
}
function notifyPanel() {
  const waiting = waitList(),
    visits = upcoming().filter((a) => a.status === "A confirmar"),
    due = followupQueue().filter((r) => r.date <= nowDate() && r.l.consent === "Autorizado");
  modal(
    "Notificações",
    `${waiting.length ? `<h3>Conversas pendentes · ${waiting.length}</h3>` + waiting.map((l) => convoRow(l)).join("") : ""}${visits.length ? "<h3>Visitas a confirmar</h3>" + visits.map((a) => shortcut(["visit:" + a.id, "calendar", lead(a.leadId).name, displayDate(a.date) + " · " + a.time])).join("") : ""}${due.length ? "<h3>Retornos de hoje e anteriores</h3>" + due.map((r) => shortcut(["draftFollowup:" + r.l.id, "history", r.l.name, "D+" + r.day + " · Revisar mensagem"])).join("") : ""}${waiting.length + visits.length + due.length ? "" : empty("Tudo em dia.", "", "verified")}`,
  );
}
function render() {
  const view = {
    dashboard,
    inbox,
    leads,
    pipeline,
    properties,
    sources: sourcePage,
    calendar,
    followups,
    lia,
    integrations,
    settings,
  }[page];
  const position = $(".kanban")?.scrollLeft,
    sidePosition = $(".sidebody")?.scrollTop,
    threadPosition = $(".threadlist")?.scrollTop;
  $("#app").innerHTML = shell(view());
  document.title = (page === "settings" ? "Configurações" : currentTitle()) + " · Rodrigo Amaral";
  if ($(".sidebody")) $(".sidebody").scrollTop = sidePosition || 0;
  if ($(".kanban")) $(".kanban").scrollLeft = position || 0;
  if ($("#composer")) {
    $("#composer").onsubmit = send;
    $(".history").scrollTop = $(".history").scrollHeight;
    $(".threadlist").scrollTop = threadPosition || 0;
  }
  if ($("#instaForm")) $("#instaForm").onsubmit = connectInsta;
  if ($("#adsForm")) $("#adsForm").onsubmit = connectAds;
  if ($("#gcalForm")) $("#gcalForm").onsubmit = connectGoogle;
  if ($("#adsAuto"))
    $("#adsAuto").onchange = async (e) => {
      const on = e.target.checked;
      try {
        await cloud.ads("auto", { valor: on });
        ADS.info.conta.auto = on;
        toast(on ? "O CRM vai corrigir os anúncios sozinho e avisar você." : "O CRM só vai sugerir. Você decide.");
      } catch (error) {
        e.target.checked = !on;
        toast(error.message);
      }
    };
  if ($("#botForm")) {
    $("#botForm").onsubmit = saveBot;
    $("#botTest").onsubmit = testBot;
    if ($("#numberForm")) $("#numberForm").onsubmit = renewNumber;
    $("#botHistory").scrollTop = $("#botHistory").scrollHeight;
  }
}
function setStatus(id, status) {
  let a = appointment(id);
  if (status === "Confirmada" && (!a.propertyId || !isCurrent(prop(a.propertyId)))) {
    newAppointment(undefined, undefined, id);
    return toast("Escolha um imóvel disponível antes de confirmar.");
  }
  a.status = status;
  save();
  closeModal();
  render();
  toast("Visita atualizada na agenda interna.");
}
function doAction(action) {
  let [cmd, id, extra] = action.split(":");
  if ($modal.open && cmd !== "more") closeModal();
  switch (cmd) {
    case "go":
      return go(id);
    case "more":
      return modal("Menu", sidebar(waitList().length, true), null, "drawer");
    case "collapse":
      collapsed = !collapsed;
      return render();
    case "closeModal":
      return closeModal();
    case "notifications":
      return notifyPanel();
    case "search":
      return modal(
        "Buscar no CRM",
        searchBox("omni", "Buscar clientes, imóveis ou conversas...") +
          '<div id="results">' +
          results() +
          "</div>",
        null,
        "searchmodal",
      );
    case "quick":
      return modal("Acesso rápido", quickList());
    case "demo":
      return modal(
        "Modo demonstração",
        `<p>${demoText}</p><div class="actions">${button("Ver integrações", "go:integrations")}${button("Testar LIA", "go:lia", true, "spark")}${cloud.configured ? button("Entrar no CRM real", "login", false, "user") : ""}</div>`,
      );
    case "profile":
      return modal(
        "Meu perfil",
        `<div class="brandblock"><img alt="Rodrigo Amaral · Corretor de imóveis" src="/logo-rodrigo-amaral.webp"><p>CRECI/MS 6256</p></div>${shortcut(["go:settings", "config", "Configurações"])}${real ? shortcut(["signOut", "logout", "Sair", cloud.account]) : shortcut(["demo", "eye", "Modo demonstração"])}`,
      );
    case "active":
      go("leads");
      leadStage = "active";
      break;
    case "stage":
      go("leads");
      leadStage = stages[+id];
      break;
    case "origin":
      go("leads");
      leadOrigin = id;
      break;
    case "pending":
      go("inbox");
      filter = "pending";
      break;
    case "upcoming":
      go("calendar");
      calView = "next";
      break;
    case "available":
      go("properties");
      available = true;
      break;
    case "open":
      return openThread(id);
    case "thread":
      selected = id;
      mobileChat = true;
      simulate = false;
      if (real) cloud.openThread(lead(id));
      break;
    case "login":
      sessionStorage.removeItem("demo");
      return boot();
    case "startDemo":
      sessionStorage.setItem("demo", "1");
      return render();
    case "signOut":
      return cloud.signOut().catch((e) => toast(e.message));
    case "botReload":
      bot.info = null;
      loadBot();
      break;
    case "botClear":
      bot.chat = [];
      break;
    case "botToggle":
      bot.draft = { ...bot.draft, ativo: !botConfig().ativo };
      render();
      return saveBot();
    case "botRetomar":
      bot.draft = { ...bot.draft, retomar: !botConfig().retomar };
      render();
      return saveBot();
    case "botInsta":
      bot.draft = { ...bot.draft, instagram: !botConfig().instagram };
      render();
      return saveBot();
    case "adOn": {
      const a = ADS.info?.anuncios.find((x) => x.id === id);
      return a && adLaunch(a);
    }
    case "adOff":
      return cloud
        .ads("pausar", { id })
        .then(() => {
          toast("Anúncio pausado.");
          return loadAds();
        })
        .catch((e) => toast(e.message));
    case "lessonSet":
      return cloud
        .robot("aprendizado_mudar", { id, ativa: extra === "on" })
        .then(loadLessons)
        .then(() => toast(extra === "on" ? "Lição em uso." : "Ele não vai mais usar essa lição."))
        .catch((e) => toast(e.message));
    case "lessonNow":
      if (bot.learning) return;
      bot.learning = true;
      refresh();
      return cloud
        .robot("aprender_agora")
        .then((x) => toast(x.novas.length ? "Ele aprendeu algo novo." : `Nota ${x.nota}/10. Nada novo para aprender.`))
        .then(loadLessons)
        .catch((e) => toast(e.message))
        .finally(() => {
          bot.learning = false;
          if (page === "lia") refresh();
        });
    case "gcalReload":
      GCAL.info = null;
      GCAL.error = "";
      refresh();
      return loadGoogle();
    case "gcalCopy":
      return navigator.clipboard
        .writeText(GCAL.info.email)
        .then(() => toast("E-mail copiado."))
        .catch(() => toast("Segure o dedo no e-mail para copiar."));
    case "gcalSync":
      return cloud
        .calendar("sincronizar")
        .then((x) => toast(x.erro || "Visitas enviadas ao Google Agenda."))
        .then(loadGoogle)
        .catch((e) => toast(e.message));
    case "gcalOff":
      return cloud
        .calendar("desconectar")
        .then(() => toast("Google Agenda desligado. O que já foi enviado continua lá."))
        .then(loadGoogle)
        .catch((e) => toast(e.message));
    case "adsAudit":
      toast("Auditando os anúncios...");
      return cloud
        .ads("auditar")
        .then(loadAds)
        .then(() => toast("Auditoria atualizada."))
        .catch((e) => toast(e.message));
    case "adApply": {
      const adId = id,
        tipo = extra;
      return cloud
        .ads("aplicar", { id: adId, tipo })
        .then(() => {
          toast({ nova_versao: "Texto novo enviado. A Meta analisa antes de mostrar.", pausar_versao: "Versão pausada. A verba segue na outra." }[tipo] || "Anúncio pausado.");
          return loadAds();
        })
        .catch((e) => toast(e.message));
    }
    case "adsReload":
      ADS.info = null;
      loadAds();
      break;
    case "adsOff":
      return modal(
        "Desconectar a conta de anúncios?",
        `<p>O CRM deixa de enviar e acompanhar anúncios. Os que já estão no Gerenciador continuam como estão, inclusive os que estiverem no ar.</p><div class="formactions">${button("Voltar", "closeModal")}${button("Desconectar", "adsOffNow", true)}</div>`,
      );
    case "adsOffNow":
      closeModal();
      return cloud
        .ads("desconectar")
        .then(() => {
          toast("Conta de anúncios desconectada.");
          return loadAds();
        })
        .catch((e) => toast(e.message));
    case "instaPick":
      closeModal();
      return connectInsta(null, id);
    case "instaOff":
      return modal(
        "Desconectar o Instagram?",
        `<p>As conversas já recebidas continuam no CRM. As novas param de chegar.</p><div class="formactions">${button("Voltar", "closeModal")}${button("Desconectar", "instaOffNow", true)}</div>`,
      );
    case "instaOffNow":
      closeModal();
      return cloud
        .disconnectInsta()
        .then(() => toast("Instagram desconectado."))
        .catch((e) => toast(e.message));
    case "alertsOn":
      return alerts(() => cloud.alertsOn(bot.info?.avisos_chave || ""), "Avisos ligados neste aparelho.");
    case "alertsOff":
      return alerts(cloud.alertsOff, "Avisos desligados neste aparelho.");
    case "alertsTest":
      return alerts(async () => {
        if (!(await cloud.robot("aviso_testar")).enviados) throw new Error("O aviso não saiu. Desligue e ligue de novo.");
      }, "Aviso enviado.");
    case "askRemove":
      return askRemove(id, extra);
    case "removeNow":
      return removeNow(id, extra);
    case "askReset":
      return modal(
        "Restaurar os dados de exemplo?",
        `<p>O que você cadastrou neste navegador será apagado. Exporte antes se quiser guardar.</p><div class="formactions">${button("Voltar", "closeModal")}${button("Restaurar exemplo", "resetNow", true)}</div>`,
      );
    case "resetNow":
      restoreDemo();
      go("dashboard");
      return toast("Dados de exemplo restaurados.");
    case "import":
      return importFile();
    case "newNumber":
      return newNumber();
    case "editFinance":
      return editFinance(id);
    case "showCpf":
      return modal("CPF", `<p class="bigcpf">${esc(cpfText(lead(id).finance.fin_cpf))}</p>`);
    case "copyFinance": {
      const f = lead(id).finance;
      const text = Object.entries(FINANCE)
        .filter(([k]) => f[k])
        .map(([k, label]) => `${label}: ${financeText(k, f[k])}`)
        .join("\n");
      return navigator.clipboard
        .writeText(text)
        .then(() => toast("Dados copiados, com o CPF. Cole só onde for seguro."))
        .catch(() => modal("Dados da simulação", `<p style="white-space:pre-line">${esc(text)}</p>`));
    }
    case "readClient": {
      const open = $("#modal").open;
      toast("Lendo a conversa...");
      return cloud.readClient(lead(id)).then((n) => {
        render();
        if (open) modal(lead(id).name, detailsContent(lead(id)));
        toast(n ? "Ficha atualizada com o que o cliente contou." : "Nada novo na conversa.");
      }, (e) => toast(e.message));
    }
    case "copyPage": {
      const url = propertyLink(prop(id));
      return navigator.clipboard
        .writeText(url)
        .then(() => toast("Link copiado. Cole na conversa, na bio ou no story."))
        .catch(() => modal("Link do imóvel", `<p>${esc(url)}</p>`));
    }
    case "copyLink": {
      const url = waLink(
        cloud.channel.numero_exibicao,
        `Olá! Tenho interesse no imóvel cód. ${prop(id).code}`,
      );
      return navigator.clipboard
        .writeText(url)
        .then(() => toast("Link copiado. Cole na bio, no post ou no story."))
        .catch(() => modal("Link do WhatsApp", `<p>${esc(url)}</p>`));
    }
    case "media":
      return openMedia(id);
    case "askVisit": {
      const a = appointment(id),
        l = lead(a.leadId),
        p = prop(a.propertyId);
      selected = l.id;
      simulate = false;
      drafts.set(l.id + "-human", {
        text: `Oi, ${l.name.split(" ")[0]}! Confirmando nossa visita${p ? ` ao imóvel ${p.title}` : ""}: ${displayDate(a.date)}, às ${a.time}. Posso contar com você?`,
        channel: lastChannel(l),
      });
      return openThread(l.id);
    }
    case "backChat":
      mobileChat = false;
      break;
    case "brief":
      return modal(lead(id).name, detailsContent(lead(id)));
    case "newLead":
      return editLead();
    case "laneLead":
      return editLead(null, stages[id]);
    case "editLead":
      return editLead(id);
    case "newSource":
      return editSource();
    case "editSource":
      return editSource(id);
    case "linkProperty":
      return editProperty(undefined, id);
    case "property":
      return propertyInfo(id);
    case "newProperty":
      return editProperty();
    case "importProperty":
      return importProperty();
    case "editProperty":
      return editProperty(id);
    case "adMaker":
      return adMaker(id);
    case "newIncoming":
      return newIncoming(id);
    case "sample":
      newIncoming();
      $("#f-name").value = "Cliente de teste";
      $("#f-message").value =
        "Quero comprar uma casa em Itapoá, com três quartos, até 600 mil. Vou financiar.";
      return;
    case "resolve": {
      const l = lead(id);
      l.doneAt = new Date().toISOString();
      const waiting = real && l.handoff && l.chatId;
      l.handoff = false;
      save();
      if (waiting) cloud.setBot(l, false).catch((e) => toast(e.message));
      toast("Conversa resolvida. Volta a ficar pendente se o cliente escrever.");
      break;
    }
    case "askJoin":
      return askJoin(id, extra);
    case "joinNow":
      return joinNow(id, extra);
    case "notSame": {
      const l = lead(id);
      l.notSame = [...(l.notSame || []), extra];
      save();
      break;
    }
    case "toggleLeadAI":
      if (real) {
        const l = lead(id);
        return cloud
          .setBot(l, !l.ai)
          .then((answering) => {
            render();
            toast(
              !l.ai
                ? "Você assumiu esta conversa."
                : answering
                  ? "O robô está respondendo ao cliente."
                  : "O robô responde a partir da próxima mensagem.",
            );
          })
          .catch((e) => toast(e.message));
      }
      lead(id).ai = !lead(id).ai;
      if (lead(id).ai) lead(id).handoff = false;
      save();
      toast(lead(id).ai ? "LIA ativada para esta conversa." : "Você assumiu esta conversa.");
      break;
    case "switch":
      state[id] = !state[id];
      save();
      break;
    case "suggest":
      return suggest(id);
    case "insert": {
      let draft = drafts.get(draftId()) || {};
      drafts.set(draftId(), {
        ...draft,
        text: [draft.text, listingText(prop(id))].filter(Boolean).join("\n\n"),
        propertyId: id,
      });
      render();
      $("#messageText").focus();
      return;
    }
    case "compose":
      simulate = id === "client";
      render();
      $("#messageText").focus();
      return;
    case "followupSettings":
      return followupSettings();
    case "draftFollowup":
      return draftFollowup(id);
    case "calendarSettings":
      return calendarSettings();
    case "blockDays":
      return blockDays();
    case "unblock": {
      const c = state.calendarSettings;
      c.blocked = (c.blocked || []).filter((b) => blockKey(b) !== id);
      save();
      toast("Dias liberados para visitas.");
      break;
    }
    case "newAppointment":
      return newAppointment(id);
    case "newAt":
      return newAppointment(undefined, id);
    case "reschedule":
      return newAppointment(undefined, undefined, id);
    case "visit":
      return visit(id);
    case "week":
      calDate = datePlus(calDate, +id);
      break;
    case "openDay":
      go("calendar");
      calDate = id;
      break;
    case "day":
      calDate = id;
      break;
    case "changeView":
      calView = id;
      break;
    case "confirmVisit":
      return setStatus(id, appointment(id).status === "Confirmada" ? "Realizada" : "Confirmada");
    case "cancelVisit":
      return modal(
        "Cancelar esta visita?",
        `<p>${esc(lead(appointment(id).leadId).name)} · ${displayDate(appointment(id).date)} às ${appointment(id).time}</p><div class="formactions">${button("Voltar", "visit:" + id)}${button("Cancelar visita", "cancelNow:" + id, true)}</div>`,
      );
    case "cancelNow":
      return setStatus(id, "Cancelada");
    case "connect": {
      let [name, desc, steps] = channelDetails[id];
      return modal(
        name,
        `<p>${desc}</p><ul>${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>${hint("Conexão pendente. Nunca inclua chaves de acesso nas anotações.")}`,
      );
    }
    case "export": {
      let a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
      );
      a.download = "rodrigo-amaral-crm-" + today() + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      return;
    }
    case "left":
    case "right":
      return $(".kanban").scrollBy({
        left: (cmd === "left" ? -1 : 1) * ($(".lane").offsetWidth + 14),
        behavior: "smooth",
      });
  }
  render();
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-action]");
  if (b) {
    e.preventDefault();
    doAction(b.dataset.action);
  }
  if (e.target === $modal) closeModal();
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !$modal.open && $(".shell")) {
    e.preventDefault();
    doAction("search");
  }
  if (e.key === "Enter" && !e.isComposing) {
    if (e.target.id === "omni") $("#results button")?.click();
    if (e.target.id === "messageText" && !e.shiftKey && matchMedia("(pointer:fine)").matches) send(e);
    if (e.target.id === "botText" && !e.shiftKey && matchMedia("(pointer:fine)").matches) testBot(e);
  }
});
function cacheDraft() {
  drafts.set(draftId(), {
    ...drafts.get(draftId()),
    text: $("#messageText").value,
    channel: $("#sendChannel").value,
  });
}
function move(id, stage) {
  const l = lead(id);
  if (!l || !stages.includes(stage)) return;
  l.stage = stage;
  save();
  render();
  if (!$modal.open) toast("Etapa atualizada.");
}
document.addEventListener("change", (e) => {
  const el = e.target,
    val = el.value;
  if (el.dataset.stage) return move(el.dataset.stage, val);
  switch (el.id) {
    case "leadStage":
      leadStage = val;
      break;
    case "leadIntent":
      leadIntent = val;
      break;
    case "originFilter":
      leadOrigin = val;
      break;
    case "pipelineIntent":
      pipelineIntent = val;
      break;
    case "propFilter":
      propFilter = val;
      break;
    case "available":
      available = el.checked;
      break;
    case "calDate":
      if (!val) return;
      calDate = val;
      break;
    case "followFilter":
      followFilter = val;
      break;
    case "filter":
      filter = val;
      break;
    case "sendChannel":
      cacheDraft();
      if (real && !simulate) $("#route").textContent = routeHint(lead(selected), val);
      return;
    case "jump":
      if (val)
        $("#lane" + val).scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
      el.value = "";
      return;
    default:
      return;
  }
  render();
});
document.addEventListener("input", (e) => {
  let el = e.target,
    key = el.id,
    val = el.value;
  if (key === "messageText") return cacheDraft();
  if (key === "metaToken") return (bot.token = val);
  if (key === "igToken") return (bot.igToken = val);
  if (key === "adsToken") return (ADS.token = val);
  if (key === "gcalMail") return (GCAL.mail = val);
  if (key === "botText") return (bot.text = val);
  if (key.startsWith("bot-")) {
    const name = { nome: "nome", limite: "limite_diario", conhecimento: "conhecimento" }[key.slice(4)];
    return (bot.draft = { ...bot.draft, [name]: val });
  }
  if (key === "omni") {
    $("#results").innerHTML = results(val);
    return;
  }
  if (!["inboxSearch", "leadSearch", "propSearch"].includes(key)) return;
  let pos = el.selectionStart;
  if (key === "inboxSearch") query = val;
  if (key === "leadSearch") searchLead = val;
  if (key === "propSearch") searchProp = val;
  render();
  let next = $("#" + key);
  next.focus({ preventScroll: true });
  next.setSelectionRange(pos, pos);
});
document.addEventListener("dragstart", (e) => {
  let c = e.target.closest("[data-drag]");
  if (c) e.dataTransfer.setData("text/plain", c.dataset.drag);
});
document.addEventListener("dragover", (e) => {
  let c = e.target.closest("[data-drop]");
  if (c) {
    e.preventDefault();
    c.classList.add("dragover");
  }
});
document.addEventListener("dragleave", (e) => {
  e.target.closest("[data-drop]")?.classList.remove("dragover");
});
document.addEventListener("drop", (e) => {
  let c = e.target.closest("[data-drop]");
  if (c) {
    e.preventDefault();
    c.classList.remove("dragover");
    move(e.dataTransfer.getData("text/plain"), c.dataset.drop);
  }
});

// ---------------------------------------------------------------- excluir, importar, arquivos
function askRemove(kind, id) {
  const item = { lead, property: prop, source: sourceById }[kind](id);
  const detail = {
    lead: `A ficha, as visitas${real && item.contactId ? ", as conversas do WhatsApp" : ""} e o histórico serão apagados.`,
    property: "O imóvel sai do catálogo. As visitas ficam na agenda, sem o imóvel.",
    source: "Os imóveis vinculados continuam no catálogo, como captação própria.",
  }[kind];
  modal(
    `Excluir ${item.name || item.title}?`,
    `<p>${detail} Não dá para desfazer.</p><div class="formactions">${button("Voltar", "closeModal", true)}${button("Excluir", `removeNow:${kind}:${id}`).replace('class="btn ', 'class="btn danger ')}</div>`,
  );
}
async function removeNow(kind, id) {
  try {
    if (real && kind !== "source") await cloud.remove(kind, id);
  } catch (e) {
    return toast(e.message);
  }
  if (kind === "lead") {
    state.leads = state.leads.filter((l) => l.id !== id);
    state.appointments = state.appointments.filter((a) => a.leadId !== id);
    if (selected === id) selected = state.leads[0]?.id;
    mobileChat = false;
  }
  if (kind === "property") {
    state.properties = state.properties.filter((p) => p.id !== id);
    state.appointments.forEach((a) => a.propertyId === id && (a.propertyId = ""));
    state.leads.forEach((l) => {
      const m = memory(l);
      m.presented = m.presented.filter((x) => x !== id);
      if (m.propertyId === id) m.propertyId = "";
    });
  }
  if (kind === "source") {
    state.sources = state.sources.filter((s) => s.id !== id);
    state.properties.forEach((p) => p.sourceId === id && (p.sourceId = ""));
  }
  save();
  render();
  toast("Excluído.");
}
function importFile() {
  const input = Object.assign(document.createElement("input"), { type: "file", accept: ".json" });
  input.onchange = async () => {
    try {
      if (!restoreDemo(JSON.parse(await input.files[0].text()))) throw 0;
      go("dashboard");
      toast("Cópia importada.");
    } catch {
      toast("Esse arquivo não é uma cópia do CRM.");
    }
  };
  input.click();
}
async function openMedia(id) {
  const kind = lead(selected).messages.find((m) => m.id === id)?.media;
  modal("Arquivo recebido", '<p id="mediaBox">Carregando...</p>');
  try {
    const url = await cloud.media(id);
    const box = $("#mediaBox");
    if (!box) return URL.revokeObjectURL(url);
    box.innerHTML =
      kind === "audio"
        ? `<audio controls src="${url}"></audio>`
        : kind === "video"
          ? `<video controls playsinline src="${url}"></video>`
          : kind === "document"
            ? `<a class="btn" href="${url}" download="documento-recebido">Baixar documento</a>`
            : `<img alt="Foto enviada pelo cliente" src="${url}">`;
  } catch (e) {
    if ($("#mediaBox")) $("#mediaBox").textContent = e.message;
  }
}

// ---------------------------------------------------------------- início e login
// Redesenha com dados novos sem tirar o cursor de onde a pessoa está digitando.
function refresh() {
  const el = document.activeElement,
    id = el?.closest("#app") && el.id,
    caret = [el?.selectionStart, el?.selectionEnd],
    history = $(".history"),
    up = history && history.scrollHeight - history.scrollTop - history.clientHeight > 60,
    top = history?.scrollTop;
  if (el?.tagName === "SELECT") return;
  if (selected && !lead(selected)) {
    selected = state.leads[0]?.id;
    mobileChat = false;
  }
  render();
  if (up && $(".history")) $(".history").scrollTop = top;
  const again = id && document.getElementById(id);
  if (again) {
    again.focus({ preventScroll: true });
    if (caret[0] != null && again.setSelectionRange) again.setSelectionRange(...caret);
  }
}
const gate = (content) => {
  $("#app").innerHTML =
    `<main class="gate"><section class="card"><img src="/logo-rodrigo-amaral.webp" alt="Rodrigo Amaral · Corretor de imóveis" width="132" height="132">${content}</section></main>`;
};
function loginScreen(error = "") {
  document.title = "Entrar · Rodrigo Amaral";
  gate(
    `<h1>Entrar no CRM</h1><form id="login">${field("E-mail", "email", "", "email", 'required autocomplete="username"')}${field("Senha", "password", "", "password", 'required autocomplete="current-password"')}<p id="loginError" role="alert">${esc(error)}</p><button class="btn primary" type="submit">Entrar</button></form><p class="sub">Use o mesmo login do Cotidiana Atende.</p><p class="gatelinks">${link("Ver demonstração", "startDemo", "eye")}<a href="/">Voltar ao site</a></p>`,
  );
  $("#login").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)),
      submit = $("#login [type=submit]");
    submit.disabled = true;
    submit.textContent = "Entrando...";
    try {
      await cloud.signIn(f.email.trim(), f.password);
    } catch (err) {
      $("#loginError").textContent = err.message;
      submit.disabled = false;
      submit.textContent = "Entrar";
      return;
    }
    openCompany();
  };
}
async function openCompany() {
  gate("<p>Carregando seus dados...</p>");
  try {
    await cloud.start();
  } catch (e) {
    gate(
      `<h1>Quase lá</h1><p role="alert">${esc(e.message)}</p><div class="actions">${button("Tentar de novo", "login", true)}${button("Sair", "signOut")}</div>`,
    );
    return;
  }
  real = true;
  nav.find((n) => n[0] === "lia")[2] = "Robô do WhatsApp";
  nav.find((n) => n[0] === "lia")[1] = "bot";
  selected = recent()[0]?.id;
  calDate = nowDate();
  let back = "";
  try {
    back = sessionStorage.getItem("voltarPara") || "";
    sessionStorage.removeItem("voltarPara");
  } catch {}
  go(nav.some((n) => n[0] === back) ? back : "dashboard");
  autoUpdate();
  const url = new URL(location.href),
    wanted = url.searchParams.get("cliente");
  if (wanted) {
    url.searchParams.delete("cliente");
    history.replaceState(null, "", url);
    openFromAlert(wanted);
  }
  navigator.serviceWorker?.addEventListener("message", (e) => openFromAlert(e.data?.cliente));
  // Quem já ligou os avisos recebe a versão nova do serviço de avisos
  navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
  cloud.readAlerts();
  // Voltou ao app com uma conversa na tela: o aviso dela está lido
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && page === "inbox" && selected && (mobileChat || innerWidth > 700)) cloud.readAlerts(selected);
  });
}
// O celular guarda o app aberto por dias: ao voltar para a tela, carrega a versão nova se houver
const latest = () =>
  fetch("/versao.json", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .then((x) => x.versao || "")
    .catch(() => "");
async function autoUpdate() {
  const mine = await latest();
  if (!mine) return;
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden) return;
    const now = await latest();
    // Nunca no meio de algo que a pessoa está escrevendo ou salvando
    const writing = $modal.open || drafts.size || bot.draft || document.activeElement?.value || cloud.unsaved;
    if (!now || now === mine || writing || document.hidden) return;
    try {
      sessionStorage.setItem("voltarPara", page);
    } catch {}
    location.reload();
  });
}
async function boot() {
  let demo = !cloud.configured;
  try {
    demo ||= sessionStorage.getItem("demo") === "1";
  } catch {}
  if (demo) return render();
  gate("<p>Abrindo...</p>");
  try {
    const session = await cloud.connect((kind, text) => {
      if (!real) return;
      if (kind === "data") refresh();
      else toast(text);
    });
    if (session) openCompany();
    else loginScreen();
  } catch {
    gate(
      `<h1>Sem conexão</h1><p>Confira a internet e tente de novo.</p>${button("Tentar de novo", "login", true)}`,
    );
  }
}
boot();
