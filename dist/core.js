const $ = (s) => document.querySelector(s),
  esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m],
    ),
  money = (v) =>
    Number(v || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    }),
  uid = () => crypto.randomUUID(),
  today = () =>
    new Date().toLocaleDateString("sv-SE", {
      timeZone: state?.calendarSettings?.zone || "America/Cuiaba",
    }),
  stamp = () =>
    new Date().toLocaleTimeString("pt-BR", {
      timeZone: state?.calendarSettings?.zone || "America/Cuiaba",
      hour: "2-digit",
      minute: "2-digit",
    }),
  initials = (s) =>
    (s.replace(/[^\p{L}\p{N}\s]/gu, "").trim() || "?")
      .split(/\s+/)
      .slice(0, 2)
      .map((x) => x[0])
      .join("")
      .toUpperCase();
const channels = {
  whatsapp: "WhatsApp",
  instagram: "Instagram Direct",
  ig_comment: "Instagram comentário",
  facebook: "Facebook Messenger",
  fb_comment: "Facebook comentário",
  email: "E-mail",
  site: "Site",
  meta_ads: "Anúncios Meta",
};
const stages = [
  "Novo contato",
  "Qualificado",
  "Imóveis apresentados",
  "Visita agendada",
  "Proposta",
  "Fechado",
  "Perdido",
];
const intents = ["Comprar", "Vender", "Locação anual", "Temporada", "Administração", "Indefinido"];
const initial = () => {
  let t = today(),
    leads = [
      {
        id: "l1",
        name: "Mariana Costa",
        channel: "whatsapp",
        intent: "Comprar",
        stage: "Visita agendada",
        budget: 600000,
        city: "Itapoá",
        beds: 3,
        phone: "",
        broker: "Rodrigo",
        status: "Quente",
        ai: true,
        messages: [
          {
            from: "client",
            text: "Oi! Estou procurando uma casa em Itapoá até 600 mil.",
            time: "09:12",
          },
          {
            from: "lia",
            text: "Olá, Mariana! Sou a LIA, assistente virtual do Rodrigo Amaral. Quantos quartos você precisa?",
            time: "09:12",
          },
          { from: "client", text: "3 quartos, de preferência perto da praia.", time: "09:13" },
          {
            from: "lia",
            text: "Encontrei a Casa Jardim do Mar (R$ 549.000) e o Sobrado Costa Azul (R$ 589.000) no nosso estoque demonstrativo. Posso agendar uma visita com o Rodrigo?",
            time: "09:14",
          },
          { from: "client", text: "Vamos manter a visita de hoje às 10h?", time: "09:15" },
        ],
      },
      {
        id: "l2",
        name: "Rafael Oliveira",
        channel: "instagram",
        intent: "Temporada",
        stage: "Qualificado",
        budget: 600,
        city: "Itapoá",
        beds: 2,
        phone: "",
        broker: "Ana",
        status: "Morno",
        ai: true,
        messages: [
          {
            from: "client",
            text: "Boa tarde! Vocês têm apartamento para temporada em janeiro?",
            time: "10:20",
          },
          {
            from: "lia",
            text: "Olá, Rafael! Qual o período da sua estadia e quantas pessoas ficarão no imóvel?",
            time: "10:20",
          },
        ],
      },
      {
        id: "l3",
        name: "Carlos Souza",
        channel: "facebook",
        intent: "Vender",
        stage: "Novo contato",
        budget: 0,
        city: "Itapoá",
        beds: 0,
        phone: "",
        broker: "Não atribuído",
        status: "Morno",
        ai: true,
        messages: [
          {
            from: "client",
            text: "Tenho um terreno em Itapoá e gostaria de anunciar para venda.",
            time: "11:03",
          },
        ],
      },
      {
        id: "l4",
        name: "Ana Martins",
        channel: "email",
        intent: "Locação anual",
        stage: "Proposta",
        budget: 2800,
        city: "Itapoá",
        beds: 2,
        phone: "",
        broker: "Rodrigo",
        status: "Quente",
        ai: false,
        messages: [
          {
            from: "client",
            text: "Gostaria de receber os detalhes da locação do apartamento.",
            time: "08:45",
          },
          { from: "human", text: "Olá, Ana! Estou preparando a proposta para você.", time: "08:52" },
        ],
      },
      {
        id: "l5",
        name: "Pedro Almeida",
        channel: "site",
        intent: "Comprar",
        stage: "Imóveis apresentados",
        budget: 850000,
        city: "Itapoá",
        beds: 3,
        phone: "",
        broker: "Ana",
        status: "Morno",
        ai: true,
        messages: [
          {
            from: "client",
            text: "Gostaria de conhecer imóveis para investimento até 850 mil.",
            time: "12:10",
          },
        ],
      },
      {
        id: "l6",
        name: "Beatriz Lima",
        channel: "whatsapp",
        intent: "Comprar",
        stage: "Fechado",
        budget: 440000,
        city: "Itapoá",
        beds: 2,
        phone: "",
        broker: "Rodrigo",
        status: "Quente",
        ai: false,
        messages: [
          { from: "human", text: "Parabéns pela aquisição do seu novo imóvel!", time: "Ontem" },
        ],
      },
    ];
  return {
    leads,
    properties: [
      {
        id: "p1",
        title: "Casa Jardim do Mar",
        type: "Casa",
        intent: "Comprar",
        price: 549000,
        city: "Itapoá",
        neighborhood: "Itapema do Norte",
        beds: 3,
        baths: 2,
        area: 122,
        status: "Disponível",
      },
      {
        id: "p2",
        title: "Sobrado Costa Azul",
        type: "Sobrado",
        intent: "Comprar",
        price: 589000,
        city: "Itapoá",
        neighborhood: "Balneário Paese",
        beds: 3,
        baths: 3,
        area: 135,
        status: "Disponível",
      },
      {
        id: "p3",
        title: "Apartamento Brisa da Orla",
        type: "Apartamento",
        intent: "Locação anual",
        price: 2700,
        city: "Itapoá",
        neighborhood: "Centro",
        beds: 2,
        baths: 2,
        area: 78,
        status: "Disponível",
      },
      {
        id: "p4",
        title: "Apartamento Vista Mar",
        type: "Apartamento",
        intent: "Temporada",
        price: 480,
        city: "Itapoá",
        neighborhood: "Barra do Saí",
        beds: 2,
        baths: 1,
        area: 62,
        status: "Disponível",
      },
      {
        id: "p5",
        title: "Terreno Recanto das Palmeiras",
        type: "Terreno",
        intent: "Comprar",
        price: 240000,
        city: "Itapoá",
        neighborhood: "Pontal",
        beds: 0,
        baths: 0,
        area: 360,
        status: "Disponível",
      },
      {
        id: "p6",
        title: "Residência Mar e Sol",
        type: "Casa",
        intent: "Comprar",
        price: 790000,
        city: "Itapoá",
        neighborhood: "Itapema do Norte",
        beds: 4,
        baths: 3,
        area: 180,
        status: "Reservado",
      },
    ],
    appointments: [
      {
        id: "a1",
        leadId: "l1",
        propertyId: "p1",
        date: t,
        time: "10:00",
        broker: "Rodrigo",
        status: "A confirmar",
      },
    ],
    aiEnabled: true,
    autoQualify: true,
    autoMatch: true,
    company: "Rodrigo Amaral",
    settings: {},
    activities: [],
  };
};
function message(from, text, channel, extra = {}) {
  return { from, text, channel, time: stamp(), at: new Date().toISOString(), ...extra };
}
function norm(s) {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
function safeURL(raw) {
  try {
    let u = new URL(String(raw).trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
  } catch {
    return "";
  }
}
function sourceById(id) {
  return state.sources.find((s) => s.id === id);
}
function sourceLink(raw, label = "Abrir anúncio") {
  let url = safeURL(raw);
  return url
    ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`
    : "";
}
function leadChannels(l) {
  return l.channels?.length ? l.channels : [l.channel];
}
function memory(l) {
  return (
    l.memory ||
    (l.memory = {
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
    })
  );
}
function setupState() {
  const known = [
    {
      id: "src-imovon",
      name: "Imovon",
      url: "https://www.imovon.com.br/",
      kind: "Portal imobiliário",
      region: "A verificar",
      notes: "Conectar catálogo autorizado (API, feed ou exportação).",
      enabled: true,
    },
    {
      id: "src-info",
      name: "InfoImóveis",
      url: "https://www.infoimoveis.com.br/",
      kind: "Portal imobiliário",
      region: "Mato Grosso do Sul",
      notes: "Verificar acesso autorizado ao catálogo e parcerias.",
      enabled: true,
    },
    {
      id: "src-newhous",
      name: "Newhous",
      url: "https://newhous.vivaorlaimoveis.workers.dev/",
      kind: "Site parceiro",
      region: "Itapoá / SC",
      notes: "O site exibe imóveis de exemplo. Não importar como estoque confirmado.",
      enabled: true,
    },
    {
      id: "src-instagram",
      name: "@rodrigoamaral.imoveis",
      url: "https://www.instagram.com/rodrigoamaral.imoveis/",
      kind: "Instagram profissional",
      region: "Perfil do corretor",
      notes:
        "Conectar mídia e comentários via API autorizada da Meta; validar preço, status e unidade.",
      enabled: true,
    },
  ];
  state.sources ??= [];
  known.forEach((s) => {
    if (!state.sources.some((x) => x.id === s.id)) state.sources.push(s);
  });
  state.company = "Rodrigo Amaral";
  state.followupDays ??= [3, 7, 14];
  state.calendarMode = "Google Agenda + interna";
  state.calendarSettings ??= {
    zone: "America/Cuiaba",
    hours: ["09:00", "10:30", "14:00", "15:30"],
    weekend: true,
    duration: 60,
  };
  state.leads.forEach((l) => {
    l.broker = "Rodrigo Amaral";
    l.channels ??= [l.channel];
    l.consent ??= "Não registrado";
    l.followups ??= [];
    l.lastInbound ??= new Date().toISOString();
    l.memory ??= {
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
    };
    l.messages.forEach((m) => (m.channel ??= l.channel));
    if (!state.schema && l.id === "l1") {
      l.memory.type ||= "Casa";
      l.memory.preferences ||= "Próximo à praia";
      if (!l.memory.presented.length) l.memory.presented = ["p1", "p2"];
    }
  });
  state.properties.forEach((p) => {
    p.sourceId ??= "";
    p.url ??= "";
    p.checkedAt ??= "";
    p.notes ??= "";
    p.demo ??= !!/^p\d+$/.test(p.id);
    p.priceHistory ??= [];
  });
  state.appointments.forEach((a) => {
    a.broker = "Rodrigo Amaral";
    a.duration ??= 60;
  });
  state.schema = 3;
  save();
}
function isCurrent(p) {
  if (!p) return false;
  // Com código, está no catálogo do corretor: vale o status que ele definiu, como no site e no robô
  if (!p.sourceId || p.code) return p.status === "Disponível";
  if (!p.checkedAt || p.status !== "Disponível") return false;
  let age = (new Date(today() + "T12:00:00") - new Date(p.checkedAt + "T12:00:00")) / 86400000;
  return age >= 0 && age <= 7 && sourceById(p.sourceId)?.enabled;
}
function displayDate(v) {
  return new Date(v + "T12:00:00").toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
}
function datePlus(date, days) {
  let d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("sv-SE");
}
function nowDate() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: state.calendarSettings.zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
function timeToMin(h) {
  let [a, b] = h.split(":").map(Number);
  return a * 60 + b;
}
function slotText(slots) {
  return slots.map((s, i) => `${i + 1}) ${displayDate(s.date)}, às ${s.time}`).join("\n");
}
function selectMatches(l) {
  let m = memory(l);
  return state.properties.filter(
    (p) =>
      isCurrent(p) &&
      (!p.sourceId || sourceById(p.sourceId)?.enabled) &&
      p.intent === l.intent &&
      (!l.budget || (p.price > 0 && p.price <= l.budget)) &&
      (!l.beds || p.beds >= l.beds) &&
      (!l.city || norm(p.city) === norm(l.city)) &&
      (!m.type || p.type === m.type || (m.type === "Casa" && p.type === "Sobrado")) &&
      (!m.neighborhood || norm(p.neighborhood).includes(norm(m.neighborhood))),
  );
}
// Página do imóvel no site do corretor. É o único link que vai para o cliente:
// o do anúncio de origem (p.url) serve só para importar e conferir.
let site = "";
const setSite = (url) => (site = /^https:\/\/[^\s/]+/.test(url || "") ? url.replace(/\/+$/, "") : "");
const propertyLink = (p) =>
  site && p?.code && p.status === "Disponível" ? `${site}/imovel/${encodeURIComponent(p.code)}` : "";
function listingText(p) {
  return `${p.title} — ${p.price ? money(p.price) : "valor sob consulta"}${p.intent === "Temporada" ? "/diária" : p.intent === "Locação anual" ? "/mês" : ""}, ${[p.beds && p.beds + (p.beds === 1 ? " quarto" : " quartos"), p.baths && p.baths + (p.baths === 1 ? " banheiro" : " banheiros"), p.neighborhood, p.city].filter(Boolean).join(", ")}.${p.demo ? " (exemplo)" : p.sourceId && !isCurrent(p) ? " (preço/disponibilidade a confirmar)" : ""}${propertyLink(p) ? " " + propertyLink(p) : ""}`;
}
function chooseQuestion(l, excluded = []) {
  let m = memory(l),
    list = [
      [
        "intent",
        l.intent === "Indefinido",
        "Você está pensando em comprar, alugar ou anunciar um imóvel?",
      ],
      ["city", !l.city, "Em qual cidade você gostaria de encontrar o imóvel?"],
      ["budget", !l.budget, "Qual faixa de valor faz sentido para você?"],
      ["purpose", l.intent === "Comprar" && !m.purpose, "A ideia é morar ou investir?"],
      [
        "type",
        !m.type && ["Comprar", "Locação anual", "Temporada"].includes(l.intent),
        "Você prefere casa, apartamento ou outro tipo de imóvel?",
      ],
      ["beds", !l.beds && m.type !== "Terreno", "Quantos quartos atenderiam à sua necessidade?"],
      ["payment", l.intent === "Comprar" && !m.payment, "Pensa em financiar ou pagar à vista?"],
    ];
  let q = list.find(([id, empty]) => empty && !m.asked.includes(id) && !excluded.includes(id));
  if (q) {
    m.asked.push(q[0]);
    return q[2];
  }
  return "";
}
function followupQueue() {
  let rows = [];
  state.leads.forEach((l) => {
    if (["Fechado", "Perdido"].includes(l.stage) || l.consent === "Não deseja") return;
    let base = new Date(l.lastInbound || Date.now()).toLocaleDateString("sv-SE", {
      timeZone: state.calendarSettings.zone,
    });
    for (let day of state.followupDays) {
      if (!l.followups.includes(day)) {
        rows.push({ l, day, date: datePlus(base, day) });
        break;
      }
    }
  });
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
function googleLink(a) {
  let d = a.date.replaceAll("-", ""),
    start = a.time.replace(":", "") + "00",
    endMin = timeToMin(a.time) + (a.duration || 60),
    endDate = endMin >= 1440 ? datePlus(a.date, 1).replaceAll("-", "") : d,
    end =
      String(Math.floor((endMin % 1440) / 60)).padStart(2, "0") +
      String(endMin % 60).padStart(2, "0") +
      "00";
  let params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Visita imobiliária — " + (prop(a.propertyId)?.title || "Imóvel a confirmar"),
    dates: d + "T" + start + "/" + endDate + "T" + end,
    ctz: state.calendarSettings.zone,
    details:
      "Visita registrada no CRM Rodrigo Amaral. Revise e confirme os dados antes de salvar.",
  });
  return "https://calendar.google.com/calendar/render?" + params.toString();
}

const storageKey = "viva-orla-demo-v1";
let state,
  storageError = false;
function seed() {
  const data = initial();
  const records = [
    [
      "Fernanda Lopes",
      "whatsapp",
      0,
      "Comprar",
      "Campo Grande",
      0,
      "Gostei da casa com piscina. Ainda está disponível?",
    ],
    ["André Reis", "instagram", 0, "Comprar", "Campo Grande", 560000],
    ["Luiza Prado", "whatsapp", 0, "Locação anual", "Itapoá", 3100],
    ["Gustavo Lopes", "facebook", 0, "Vender", "Campo Grande", 0],
    ["Vanessa Garcia", "instagram", 0, "Comprar", "Itapoá", 790000],
    ["Augusto Pinheiro", "whatsapp", 1, "Comprar", "Itapoá", 720000],
    ["Débora Santos", "email", 1, "Comprar", "Campo Grande", 380000],
    ["Isabela Machado", "whatsapp", 1, "Temporada", "Itapoá", 900],
    ["Diego Vieira", "facebook", 1, "Comprar", "Itapoá", 650000],
    ["Luís Ferreira", "instagram", 2, "Comprar", "Itapoá", 600000],
    ["Paula Nunes", "whatsapp", 2, "Comprar", "Itapoá", 890000],
    ["Fábio Monteiro", "instagram", 2, "Locação anual", "Itapoá", 2800],
    ["Camila Ribeiro", "whatsapp", 3, "Comprar", "Itapoá", 670000],
    ["Bruno Alves", "instagram", 3, "Locação anual", "Itapoá", 3200],
    ["Laura Barbosa", "whatsapp", 4, "Comprar", "Itapoá", 250000],
  ];
  const start = Date.now();
  records.forEach(([name, channel, i, intent, city, budget, text], j) => {
    data.leads.push({
      id: "demo" + j,
      name,
      channel,
      intent,
      stage: stages[i],
      budget,
      city,
      beds: 0,
      broker: "Rodrigo Amaral",
      status: i >= 3 ? "Quente" : "Morno",
      ai: i < 3,
      messages: text ? [{ from: "client", text, time: "12:28" }] : [],
      lastInbound: new Date(start - ((j === 5 ? 4 : 1) * 86400000 + j * 1200)).toISOString(),
      consent: j === 5 ? "Autorizado" : "Não registrado",
    });
  });
  data.leads.slice(0, 7).forEach((l, i) => {
    l.updated = start - [60, 40, 28, 70, 13, 1440, 3][i] * 60000;
  });
  data.appointments.push(
    {
      id: "a2",
      leadId: "demo12",
      propertyId: "p2",
      date: today(),
      time: "14:00",
      status: "Confirmada",
    },
    {
      id: "a3",
      leadId: "demo13",
      propertyId: "p3",
      date: today(),
      time: "16:30",
      status: "Confirmada",
    },
  );
  return data;
}
try {
  state = JSON.parse(localStorage.getItem(storageKey)) || seed();
} catch {
  storageError = true;
  state = seed();
}
// No modo real, a gravação vai para o banco (cloud.js) e nada fica no navegador.
let remote = null;
function useRemote(saver) {
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, {
    leads: [],
    properties: [],
    appointments: [],
    aiEnabled: true,
    autoQualify: true,
    autoMatch: true,
    schema: 3,
  });
  storageError = false;
  remote = () => {};
  setupState();
  remote = saver;
}
function restoreDemo(data) {
  if (data && !["leads", "properties", "appointments"].every((k) => Array.isArray(data[k])))
    return false;
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, data || seed());
  setupState();
  return true;
}
function save() {
  if (remote) {
    remote();
    return true;
  }
  if (storageError) return false;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    storageError = true;
    return false;
  }
}
const lead = (id) => state.leads.find((l) => l.id === id),
  prop = (id) => state.properties.find((p) => p.id === id);
const toMinute = (date, hour) => Math.floor(Date.parse(date + "T00:00:00Z") / 60000) + timeToMin(hour);
function slotFree(date, time, duration = state.calendarSettings.duration, ignore = "") {
  const start = toMinute(date, time);
  return (
    Number.isFinite(start) &&
    !state.appointments.some((a) => {
      const dateTime = toMinute(a.date, a.time);
      return (
        a.id !== ignore &&
        a.status !== "Cancelada" &&
        dateTime < start + duration &&
        start < dateTime + (a.duration || 60)
      );
    })
  );
}
// Dia sem visitas (serviço, viagem). Devolve o bloqueio ou undefined.
const blockedDay = (date) =>
  (state.calendarSettings.blocked || []).find((b) => b.from <= date && date <= (b.to || b.from));
function findSlots(request = "") {
  const result = [],
    t = norm(request),
    day = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"].findIndex((x) =>
      t.replace(/\ba segunda (?:opcao|casa|unidade)\b/g, "").includes(x),
    );
  const exact = t.includes("depois de amanha") ? 2 : t.includes("amanha") ? 1 : /\bhoje\b/.test(t) ? 0 : null;
  const wanted = t.match(/\b(?:as |pelas )?(\d{1,2})(?:\s*horas?|hs?|:)(\d{2})?\b/);
  for (let n = exact ?? 1; n <= (exact ?? 21) && result.length < 3; n++) {
    let date = datePlus(nowDate(), n),
      wd = new Date(date + "T12:00:00").getDay();
    if ((day >= 0 && wd !== day) || (!state.calendarSettings.weekend && (wd === 0 || wd === 6)) || blockedDay(date))
      continue;
    for (let time of state.calendarSettings.hours) {
      if (
        (!n && time <= stamp()) ||
        (/\bmanha\b/.test(t) && time >= "12:00") ||
        (t.replace("boa tarde", "").includes("tarde") && (time < "12:00" || time >= "18:00")) ||
        (t.replace("boa noite", "").includes("noite") && time < "18:00") ||
        (wanted && timeToMin(time) !== +wanted[1] * 60 + Number(wanted[2] || 0))
      )
        continue;
      if (slotFree(date, time)) {
        result.push({ date, time });
        if (result.length === 3) break;
      }
    }
  }
  // Sem vaga na hora pedida: oferece os outros horários do mesmo dia.
  if (!result.length && wanted) return findSlots(t.replace(wanted[0], " "));
  return result;
}
function moneyExtract(raw) {
  let t = norm(raw).replace(
    /(\d+)(?:[.,]\d+)*\s*(quartos?|dormitorios?|banheiros?|pessoas|vagas?|dias?|metros|m2|m²)\b/g,
    " ",
  );
  let m =
    t.match(
      /(?:r\$\s*|ate\s+|orcamento\s+(?:de\s+)?|por\s+|valor\s+(?:de\s+)?)(\d+(?:[.,]\d+)*)\s*(milhao|milhoes|mil|k)?/,
    ) ||
    t.match(/(\d+(?:[.,]\d+)*)\s*(milhao|milhoes|mil|k)\b/) ||
    t.trim().match(/^(\d{3,}(?:[.,]\d+)*|\d{1,3}(?:\.\d{3})+)$/);
  if (!m) return null;
  // Telefone, CPF, dia do mês, hora e porcentagem não são preço.
  const value = m[2] ? 0 : Number(m[1].replace(/\./g, "").replace(",", "."));
  if (!m[2] && (value < 100 || value > 99999999 || /^0/.test(m[1]))) return null;
  if (m[2]) return Number(m[1].replace(",", ".")) * (["mil", "k"].includes(m[2]) ? 1000 : 1000000);
  return value;
}

function bookSlot(l, slot) {
  let m = memory(l);
  if (
    slot.date < nowDate() ||
    (slot.date === nowDate() && slot.time <= stamp()) ||
    (m.propertyId && !isCurrent(prop(m.propertyId))) ||
    !slotFree(slot.date, slot.time)
  )
    return false;
  state.appointments.push({
    id: uid(),
    leadId: l.id,
    propertyId: m.propertyId || "",
    date: slot.date,
    time: slot.time,
    broker: "Rodrigo Amaral",
    duration: state.calendarSettings.duration,
    status: "A confirmar",
    origin: "Atendimento simulado",
  });
  l.stage = "Visita agendada";
  l.status = "Quente";
  m.slots = [];
  return true;
}
// Extrai da mensagem os dados da ficha. Usada na simulação e no registro de conversas reais.
function qualify(l, raw) {
  const text = String(raw).trim(),
    t = norm(text),
    m = memory(l);
  if (/\b(vender|anunciar|captar|vendo meu)\b/.test(t)) l.intent = "Vender";
  else if (/\b(temporada|diaria|ferias|hospedagem)\b/.test(t)) l.intent = "Temporada";
  else if (/\b(administrar|administracao)\b/.test(t)) l.intent = "Administração";
  else if (
    /\b(alugar|aluguel|locacao)\b/.test(t) &&
    !/\b(?:sair do aluguel|comprar|compra|investir|investimento)\b/.test(t) &&
    l.intent !== "Temporada"
  )
    l.intent = "Locação anual";
  else if (/\b(comprar|compra|para venda|aquisicao|sair do aluguel|investir|investimento)\b/.test(t))
    l.intent = "Comprar";
  let mt = t.match(
    /(\d{1,2}|um|uma|dois|duas|tres|quatro|cinco)\s*(?:quartos|quarto|dormitorios|dormitorio)/,
  );
  if (mt)
    l.beds =
      Number(mt[1]) || { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5 }[mt[1]] || 0;
  const deposit = t.match(
    /(?:\bentrada\s*(?:de |em |: ?)?(?:r\$\s*)?\d+(?:[.,]\d+)*\s*(?:milhao|milhoes|mil|k)?|(?:r\$\s*)?\d+(?:[.,]\d+)*\s*(?:milhao|milhoes|mil|k)?\s*(?:de |para |como )?entrada\b)/,
  );
  if (deposit) {
    let entry = moneyExtract(deposit[0].replace(/.*?(\d)/, "R$ $1"));
    if (entry) m.entry = entry;
  }
  const b = moneyExtract(
    (deposit ? t.replace(deposit[0], "") : t).replace(
      /\b(?:renda|salario|ganho|ganhamos|recebo)\b[^\d,.;]{0,30}(?:r\$\s*)?\d+(?:[.,]\d+)*\s*(?:mil|k)?/g,
      " ",
    ),
  );
  if (b > 0 && (!/\b(qual|quanto|custa|preco)\b/.test(t) || /\bate\b/.test(t)))
    l.budget = l.intent === "Comprar" && b < 2000 ? b * 1000 : b; // "até 350" = 350 mil
  let cityNames = [
    ...new Set([
      "Campo Grande",
      "Itapoá",
      "São Gabriel do Oeste",
      "Dourados",
      "Joinville",
      "Garuva",
      "Ponta Porã",
      "Bonito",
      "Três Lagoas",
      ...state.properties.map((x) => x.city),
    ]),
  ];
  // "Bonito" também é adjetivo: só vale como cidade depois de "em" ou "para".
  let c = cityNames.find(
    (x) =>
      x &&
      (x === "Bonito"
        ? /\b(?:em|para|de) bonito\b/.test(t) || t === "bonito"
        : (" " + t.replace(/[^a-z0-9]+/g, " ") + " ").includes(
            " " + norm(x).replace(/[^a-z0-9]+/g, " ").trim() + " ",
          )),
  );
  if (c) l.city = c;
  else if (
    m.asked.at(-1) === "city" &&
    !l.city &&
    /^[\p{L} ]{2,45}$/u.test(text) &&
    !/(comprar|reais|viajar|visita|quartos?|mil\b|casa|ajuda|apartamento|aluguel|vender|oi\b|ola\b)/.test(
      t,
    )
  )
    l.city = text.replace(/^(?:em |na cidade de )/i, "");
  if (/\bterreno\b/.test(t)) m.type = "Terreno";
  else if (/\b(apartamento|apto|ape)\b/.test(t)) m.type = "Apartamento";
  else if (/\bsobrado\b/.test(t)) m.type = "Sobrado";
  else if (/\bcasa\b/.test(t)) m.type = "Casa";
  if (/\b(morar|moradia|sair do aluguel)\b/.test(t)) m.purpose = "Moradia";
  else if (/\b(investir|investimento|renda extra|renda passiva|para alugar depois)\b/.test(t)) m.purpose = "Investimento";
  else if (/\bferias\b/.test(t)) m.purpose = "Férias";
  if (/\b(a vista|avista|(?:nao|sem) (?:\w+ )?(?:financiar|financiamento))\b/.test(t))
    m.payment = "À vista";
  else if (/\b(financiar|financiamento|financiado)\b/.test(t)) m.payment = "Financiamento";
  let neighborhood = state.properties.find((x) => x.neighborhood && t.includes(norm(x.neighborhood)));
  if (neighborhood) m.neighborhood = neighborhood.neighborhood;
  else if (
    m.asked.at(-1) === "neighborhood" &&
    !m.neighborhood &&
    text.length < 45 &&
    !text.includes("?")
  )
    m.neighborhood = text;
  if (/\b(perto da praia|proximo a praia|vista mar|perto do mar)\b/.test(t)) {
    m.preferences = [
      ...new Set([...m.preferences.split("; "), "Próximo à praia"].filter(Boolean)),
    ].join("; ");
  }
  if (/\b(piscina|garagem|pet|pets|escola|quintal)\b/.test(t)) {
    let tags = t.match(/\b(piscina|garagem|pet|pets|escola|quintal)\b/g) || [];
    m.preferences = [...new Set([...m.preferences.split("; "), ...tags].filter(Boolean))].join("; ");
  }
  if (l.intent !== "Indefinido" && l.stage === "Novo contato") l.stage = "Qualificado";
  if (l.budget && (l.beds || m.type === "Terreno")) l.status = "Quente";
}
function receive(l, raw, ch, linkedUrl = "") {
  let text = String(raw).trim();
  if (!text) return;
  ch = ch || leadChannels(l).at(-1) || l.channel;
  l.messages.push(message("client", text, ch));
  l.updated = Date.now();
  l.handoff = false;
  l.lastInbound = new Date().toISOString();
  l.followups = [];
  l.channels = [...new Set([...leadChannels(l), ch])];
  let t = norm(text),
    m = memory(l),
    first = l.messages.filter((x) => x.from === "client").length === 1;
  let previously = {
    city: l.city,
    budget: l.budget,
    beds: l.beds,
    type: m.type,
    purpose: m.purpose,
    payment: m.payment,
    intent: l.intent,
  };
  let reply = "",
    p;
  const prior =
    l.messages
      .slice(0, -1)
      .filter((x) => x.from !== "client")
      .at(-1)?.text || "";
  const waitingVisit = state.appointments.find(
    (a) => a.leadId === l.id && a.date >= nowDate() && ["A confirmar", "Confirmada"].includes(a.status),
  );
  if (
    /\b(nao quero receber|nao quero mais contato|nao me procure|pare de enviar|nao me envie|remover meu contato|cancelar mensagens|(?:nao tenho interesse|nao estou interessad[oa])(?! (?:em|n[oa]s?|ness[ea]s?|nest[ea]s?|por|mais (?:em|n[oa]s?|ness[ea]s?))\b))\b/.test(
      t,
    )
  ) {
    l.consent = "Não deseja";
    let active = state.aiEnabled && l.ai;
    l.ai = false;
    reply = "Tudo certo, vou interromper o acompanhamento. Obrigada por avisar!";
    if (active) l.messages.push(message("lia", reply, ch));
    save();
    return;
  }
  // Quem pediu para sair e voltou a escrever precisa de uma pessoa, sem resposta automática.
  if (l.consent === "Não deseja") l.handoff = true;
  if (state.autoQualify) qualify(l, text);
  let url = linkedUrl || (text.match(/https?:\/\/[^\s]+/i) || [])[0];
  if (url) {
    let valid = safeURL(url.replace(/[.,;]+$/, ""));
    if (valid) {
      m.originUrl = valid;
      p = state.properties.find((x) => safeURL(x.url) === valid);
      if (p) m.propertyId = p.id;
    }
  }
  if (!p && !url) p = state.properties.find((x) => norm(x.title) && t.includes(norm(x.title)));
  if (!p && !url && m.presented.length) {
    let n = t.match(/\b(?:[ao] |opcao |imovel )(primeir[oa]|segund[oa]|terceir[oa])\b(?!-feira)/);
    if (n) p = prop(m.presented[n[1].startsWith("pri") ? 0 : n[1].startsWith("seg") ? 1 : 2]);
  }
  if (!p && !url && m.propertyId) p = prop(m.propertyId);
  if (url && !p) m.propertyId = "";
  if (p) m.propertyId = p.id;
  if (!state.aiEnabled || !l.ai || l.consent === "Não deseja") {
    save();
    return;
  }
  if (
    /\b(rodrigo|corretor|atendente|humano|falar com|negociar|contraproposta|desconto|documentacao|aprovar financiamento)\b/.test(
      t,
    ) &&
    /\b(falar|conversar|negociar|contraproposta|desconto|documentacao|aprovar|atendente|humano)\b/.test(
      t,
    )
  ) {
    reply =
      "Vou deixar o Rodrigo a par do que conversamos, sem você precisar repetir nada. Ele assume daqui para confirmar os detalhes.";
    l.ai = false;
    l.status = "Quente";
  } else if (
    waitingVisit &&
    /\b(cancelar|desmarcar|trocar o horario|remarcar|reagendar|adiar)\b/.test(t)
  ) {
    reply = "Vou avisar o Rodrigo sobre a alteração. Ele confirma com você antes de mudar a visita.";
    l.ai = false;
  } else if (
    waitingVisit &&
    /\b(confirmar|confirmada|mantida|manter|qual horario|que horas)\b/.test(t)
  ) {
    reply =
      "A visita de " +
      displayDate(waitingVisit.date) +
      ", às " +
      waitingVisit.time +
      (waitingVisit.status === "Confirmada"
        ? ", está confirmada."
        : ", ainda aguarda confirmação do Rodrigo. Vou avisá-lo por aqui.");
    if (waitingVisit.status !== "Confirmada") l.ai = false;
  } else if ((url && !p) || (p && !isCurrent(p))) {
    reply =
      "Vou deixar o Rodrigo conferir esse anúncio antes de informar preço ou disponibilidade. Já registrei o que você me passou.";
    l.ai = false;
    l.status = "Quente";
  } else if (
    m.slots.length &&
    /^(?:(?:quero |prefiro |pode ser )?(?:a )?(?:opcao |horario )?)?[123](?:[!. ]*)$/.test(t)
  ) {
    let n = Number((t.match(/[123]/) || [])[0]),
      slot = m.slots[n - 1];
    if (slot && bookSlot(l, slot))
      reply = `Registrei o horário de ${displayDate(slot.date)}, às ${slot.time}, na agenda interna. O Rodrigo ainda precisa confirmar o imóvel e o compromisso. Você não precisa repetir seus dados.`;
    else {
      m.slots = findSlots(m.requestedTime);
      if (m.slots.length)
        reply =
          "Esse horário não está mais disponível. Tenho estas alternativas para você escolher pelo número.\n" +
          slotText(m.slots);
      else {
        reply =
          "Esse horário não está mais disponível. Vou pedir ao Rodrigo que verifique outras opções.";
        l.ai = false;
      }
    }
  } else if (
    /\b(visita|visitar|agendar|marcar horario|conhecer pessoalmente|ver pessoalmente)\b/.test(t) ||
    ((m.propertyId || m.presented.length) &&
      /\b(hoje|amanha|sabado|domingo|segunda-feira|terca|quarta|quinta|sexta|de manha|a tarde)\b/.test(
        t.replace(/\b(boa tarde|bom dia)\b/g, ""),
      ))
  ) {
    m.requestedTime = t;
    m.slots = findSlots(t);
    reply = m.slots.length
      ? `Claro! Separei estes horários na agenda interna (horário ${state.calendarSettings.zone === "America/Sao_Paulo" ? "de Brasília / SC" : "de MS"}):\n\n${slotText(m.slots)}\n\n${m.slots.length === 1 ? "Esse horário funciona para você?" : "Qual deles funciona melhor para você?"} Responda com o número da opção. O Rodrigo confirmará a visita.`
      : "Vou pedir ao Rodrigo para verificar novos horários. Não encontrei vagas na agenda interna.";
    if (!m.slots.length) l.ai = false;
    l.status = "Quente";
  } else if (
    p &&
    (url ||
      /\b(quanto|preco|valor|custa|disponivel|quartos|banheiros|metragem|area|detalhes|informacoes)\b/.test(
        t,
      ))
  ) {
    reply =
      listingText(p) +
      (p.area ? ` Área cadastrada: ${p.area} m².` : "") +
      (p.notes ? ` ${p.notes}.` : "") +
      " Posso confirmar com o Rodrigo o que não estiver no anúncio.";
  } else if (l.intent === "Vender" || l.intent === "Administração") {
    let q = "";
    for (const [key, missing, ask] of [
      ["city", !l.city, "Em qual cidade fica o imóvel?"],
      ["type", !m.type, "Que tipo de imóvel você tem?"],
      ["neighborhood", !m.neighborhood, "Em qual bairro ele fica?"],
      ["budget", !l.budget, "Já tem um valor em mente ou prefere uma avaliação do Rodrigo?"],
    ])
      if (missing && !m.asked.includes(key)) {
        m.asked.push(key);
        q = ask;
        break;
      }
    reply =
      (first ? `Olá, ${l.name.split(" ")[0]}! Sou a LIA, assistente virtual do Rodrigo Amaral. ` : "") +
      (first ? "Posso ajudar com o seu imóvel. " : "") +
      (q || "Vou encaminhar os dados que você já informou para o Rodrigo avaliar.");
    if (!q) l.ai = false;
  } else if (state.autoMatch && l.intent !== "Indefinido" && l.city && (l.budget || l.beds || m.type)) {
    let matches = selectMatches(l),
      changed = Object.keys(previously).some(
        (k) =>
          previously[k] !==
          {
            city: l.city,
            budget: l.budget,
            beds: l.beds,
            type: m.type,
            purpose: m.purpose,
            payment: m.payment,
            intent: l.intent,
          }[k],
      );
    let newMatches = matches.filter((x) => !m.presented.includes(x.id));
    if (newMatches.length && (changed || !m.presented.length)) {
      let chosen = newMatches.slice(0, 3);
      m.presented.push(...chosen.map((x) => x.id));
      m.offeredPrices ??= {};
      chosen.forEach((p) => (m.offeredPrices[p.id] = p.price));
      if (chosen.length === 1) m.propertyId = chosen[0].id;
      reply = `${first ? `Olá, ${l.name.split(" ")[0]}! Sou a LIA, assistente virtual do Rodrigo Amaral. ` : ""}Encontrei ${chosen.length === 1 ? "uma opção" : `${chosen.length} opções`} no catálogo:\n\n${chosen.map(listingText).join("\n\n")}\n\n${chooseQuestion(l) || "Alguma dessas opções chamou sua atenção?"}`;
      if (["Novo contato", "Qualificado"].includes(l.stage)) l.stage = "Imóveis apresentados";
    } else if (!matches.length) {
      reply =
        "Ainda não encontrei um imóvel dentro desses critérios. Deixei suas preferências com o Rodrigo para ele conferir outras opções.";
      l.ai = false;
    } else {
      let q = chooseQuestion(l);
      reply = q
        ? `Entendi! ${q}`
        : "Anotei suas preferências. Quer conhecer melhor uma das opções ou prefere que o Rodrigo acompanhe novas oportunidades?";
    }
  } else {
    let q = chooseQuestion(l);
    reply =
      (first
        ? `Olá, ${l.name.split(" ")[0]}! Sou a LIA, assistente virtual do Rodrigo Amaral. `
        : "Entendi! ") +
      (q || "Registrei seu interesse. Vou deixar o Rodrigo acompanhar o próximo passo.");
    if (!q) l.ai = false;
  }
  if (reply === prior && reply) {
    reply =
      "Deixei o que conversamos na sua ficha. O Rodrigo assume daqui para ajudar com o próximo passo.";
    l.ai = false;
  }
  if (!l.ai) l.handoff = true;
  if (reply) l.messages.push(message("lia", reply, ch));
  save();
}
// Modo real: registra o que o cliente disse em outro canal, sem resposta automática.
function receiveNote(l, raw, ch) {
  const text = String(raw).trim();
  if (!text) return;
  l.messages.push(message("client", text, ch, { note: true }));
  l.channels = [...new Set([...leadChannels(l), ch])];
  l.updated = Date.now();
  l.lastInbound = new Date().toISOString();
  l.followups = [];
  qualify(l, text);
  save();
}
const isPending = (l) =>
  !!l.handoff ||
  (l.consent !== "Não deseja" &&
    l.chatStatus !== "encerrada" &&
    l.messages.at(-1)?.from === "client" &&
    !(l.doneAt && l.doneAt >= (l.messages.at(-1).at || "")));
function waLink(phone, text = "") {
  let digits = String(phone || "").replace(/\D/g, "").replace(/^0+/, "");
  // Com "+" o código do país já veio (ex.: número de teste da Meta, +1 555...)
  const country = String(phone || "").trim().startsWith("+");
  if (!country && (digits.length === 10 || digits.length === 11)) digits = "55" + digits;
  if (digits.length < (country ? 8 : 12) || digits.length > 15) return "";
  return "https://wa.me/" + digits + (text ? "?text=" + encodeURIComponent(text) : "");
}
setupState();
export {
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
  setSite,
  receive,
  followupQueue,
  googleLink,
  message,
  qualify,
  receiveNote,
  isPending,
  waLink,
  useRemote,
  restoreDemo,
};
