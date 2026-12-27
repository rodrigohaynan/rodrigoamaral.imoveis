// Modo real: liga o CRM ao banco do Cotidiana Atende (Supabase).
// As conversas, contatos e imóveis são os mesmos do robô de WhatsApp. O que é só do
// CRM fica em crm_clientes, crm_visitas e crm_config (supabase/crm.sql).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { state, norm, memory, setSite, useRemote } from "./core.js";

const configured = /^https:\/\//.test(SUPABASE_URL) && !!SUPABASE_ANON_KEY;
const JANELA = 24 * 60 * 60 * 1000;
let sb,
  company = null,
  account = "",
  channel = null, // número de WhatsApp ligado ao robô
  insta = null, // conta do Instagram ligada ao Direct
  notify = () => {},
  ready = false;
const snap = new Map(); // última versão confirmada no banco, por linha

// Contatos do Instagram são guardados como "ig:<id>", que não é telefone
const isInsta = (id) => String(id || "").startsWith("ig:");
const digits = (v) => String(v || "").replace(/\D/g, "");
// DDD + 8 últimos dígitos: igual com ou sem 55 e com ou sem o nono dígito
function phoneKey(v) {
  if (isInsta(v)) return "";
  let d = digits(v).replace(/^0+/, "");
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  return d.length >= 10 ? d.slice(0, 2) + d.slice(-8) : "";
}
function formatPhone(v) {
  if (isInsta(v)) return "";
  const d = digits(v);
  if (!d.startsWith("55") || d.length < 12) return d ? "+" + d : "";
  return `(${d.slice(2, 4)}) ${d.slice(4, -4)}-${d.slice(-4)}`;
}
function groupBy(list, key) {
  const map = new Map();
  for (const x of list) map.set(key(x), [...(map.get(key(x)) || []), x]);
  return map;
}
const clock = (iso) =>
  new Date(iso).toLocaleTimeString("pt-BR", {
    timeZone: state.calendarSettings?.zone || "America/Cuiaba",
    hour: "2-digit",
    minute: "2-digit",
  });
const MEDIA = {
  image: "📷 Foto",
  audio: "🎤 Áudio",
  video: "🎬 Vídeo",
  document: "📄 Documento",
  sticker: "Figurinha",
  location: "📍 Localização",
  contacts: "👤 Contato",
};

// ---------------------------------------------------------------- conversões
const DERIVED = ["id", "name", "phone", "stage", "messages", "contactId", "contactIds", "chats", "chatId", "chatStatus", "chatChannel", "instaUser", "finance", "leadId"];
function clientRow(l) {
  const dados = {};
  for (const [k, v] of Object.entries(l)) {
    if (DERIVED.includes(k) || v === undefined) continue;
    // Em contatos do WhatsApp estes valores vêm da conversa
    if (l.chatId && ["ai", "handoff", "lastInbound", "updated", "windowAt"].includes(k)) continue;
    dados[k] = v;
  }
  dados.notes = l.messages.filter((m) => m.note);
  return {
    id: l.id,
    empresa_id: company.id,
    contato_id: l.contactId || null,
    nome: l.name,
    telefone: l.phone || null,
    etapa: l.stage,
    dados,
  };
}
function clientFrom(row) {
  const { notes, ...dados } = row.dados || {};
  return {
    channel: "whatsapp",
    intent: "Indefinido",
    status: "Morno",
    budget: 0,
    beds: 0,
    city: "",
    email: "",
    broker: "Rodrigo Amaral",
    consent: "Não registrado",
    followups: [],
    channels: [dados.channel || "whatsapp"],
    updated: Date.parse(row.criado_em) || Date.now(),
    lastInbound: row.criado_em,
    ...dados,
    ai: false,
    handoff: false,
    id: row.id,
    name: row.nome,
    phone: row.telefone || "",
    stage: row.etapa,
    contactId: row.contato_id || "",
    contactIds: row.contato_id ? [row.contato_id] : [],
    chats: [],
    chatId: "",
    chatChannel: "",
    instaUser: "",
    chatStatus: "",
    messages: (notes || []).map((m) => ({ ...m, note: true })),
  };
}
const messageFrom = (channel) => (m) => ({
  id: m.id,
  from: m.direcao === "entrada" ? "client" : m.autor === "bot" ? "lia" : "human",
  text: m.texto || MEDIA[m.tipo] || "Mensagem",
  at: m.criado_em,
  time: clock(m.criado_em),
  channel,
  media: m.midia ? m.tipo : "",
  failed: m.status === "falhou" ? m.erro || "Não entregue" : "",
  delivery: m.direcao === "saida" ? m.status : "",
  wamid: m.wa_message_id || "",
  ...(m.tipo === "reaction" && { reactsTo: m.reage_a || "", emoji: m.reacao || "" }),
});
// Reação (curtida) não é mensagem: aparece grudada no balão, como no WhatsApp. Emoji vazio = reação retirada
function foldReactions(list) {
  const byWamid = new Map(list.filter((m) => m.wamid && !("reactsTo" in m)).map((m) => [m.wamid, m]));
  for (const r of list)
    if ("reactsTo" in r && byWamid.has(r.reactsTo)) byWamid.get(r.reactsTo).reaction = r.emoji;
  return list.filter((m) => !("reactsTo" in m));
}
function propertyRow(p) {
  return {
    id: p.id,
    empresa_id: company.id,
    codigo: p.code,
    titulo: p.title,
    finalidade: p.intent === "Comprar" ? "venda" : "aluguel",
    tipo: p.type || null,
    bairro: p.neighborhood || null,
    cidade: p.city || null,
    uf: p.uf || null,
    valor: p.price || null,
    quartos: p.beds || null,
    area_m2: p.area || null,
    descricao: p.notes || null,
    foto_url: p.photos?.[0] || null,
    link: p.url || null,
    // O robô escreve "/mês" em todo aluguel, por isso não divulga diária de temporada
    ativo: p.status === "Disponível" && p.intent !== "Temporada",
    crm: {
      intent: p.intent,
      status: p.status,
      baths: p.baths || 0,
      address: p.address || "",
      details: p.details || {},
      internal: p.internal || {},
      sourceId: p.sourceId || "",
      checkedAt: p.checkedAt || "",
      priceHistory: p.priceHistory || [],
      photos: p.photos || [],
    },
  };
}
function propertyFrom(r) {
  const c = r.crm || {};
  const intent =
    r.finalidade === "venda" ? "Comprar" : c.intent === "Temporada" ? "Temporada" : "Locação anual";
  return {
    id: r.id,
    code: r.codigo,
    title: r.titulo,
    intent,
    type: r.tipo || "",
    neighborhood: r.bairro || "",
    city: r.cidade || "",
    price: Number(r.valor) || 0,
    beds: r.quartos || 0,
    area: Number(r.area_m2) || 0,
    notes: r.descricao || "",
    // A capa é a foto_url, que também pode ser trocada no Cotidiana Atende
    photos: [...new Set([r.foto_url, ...(c.photos || [])])].filter(Boolean),
    url: r.link || "",
    status:
      intent === "Temporada"
        ? c.status || "Indisponível"
        : r.ativo
          ? "Disponível"
          : c.status && c.status !== "Disponível"
            ? c.status
            : "Indisponível",
    baths: c.baths || 0,
    address: c.address || "",
    uf: r.uf || "",
    details: c.details || {},
    internal: c.internal || {},
    sourceId: c.sourceId || "",
    checkedAt: c.checkedAt || "",
    priceHistory: c.priceHistory || [],
    demo: false,
  };
}
const visitRow = (a) => ({
  id: a.id,
  empresa_id: company.id,
  cliente_id: a.leadId,
  imovel_id: a.propertyId || null,
  data: a.date,
  hora: a.time,
  duracao: a.duration || 60,
  status: a.status,
});
const visitFrom = (r) => ({
  id: r.id,
  leadId: r.cliente_id,
  propertyId: r.imovel_id || "",
  date: r.data,
  time: r.hora.slice(0, 5),
  duration: r.duracao,
  status: r.status,
  broker: "Rodrigo Amaral",
});
const configRow = () => ({
  empresa_id: company.id,
  dados: {
    sources: state.sources,
    followupDays: state.followupDays,
    calendarSettings: state.calendarSettings,
  },
});

// Aproveita as respostas que o robô já colheu. Só preenche o que está vazio e
// nunca copia CPF, renda ou nascimento para a ficha.
function fillFromBot(l, d) {
  const m = memory(l),
    goal = norm(d.interesse),
    blank = { ...l, memory: { ...m } };
  if (l.intent === "Indefinido")
    l.intent = goal.startsWith("comprar")
      ? "Comprar"
      : goal.startsWith("alugar")
        ? "Locação anual"
        : goal.startsWith("vender")
          ? "Vender"
          : l.intent;
  if (!l.beds) l.beds = parseInt(d.quartos) || 0;
  // "R$ 250 a 500 mil" e "Até R$ 250 mil": vale o teto da faixa
  if (!l.budget && d.faixa && !/acima/i.test(d.faixa)) {
    const top = norm(d.faixa).match(/([\d.,]+)\s*(mil|milhao|milhoes)?\s*$/);
    if (top)
      l.budget =
        Number(top[1].replace(/\./g, "").replace(",", ".")) *
        ({ mil: 1e3, milhao: 1e6, milhoes: 1e6 }[top[2]] || 1);
  }
  if (!l.city && d.fin_cidade) l.city = String(d.fin_cidade).split("/")[0].trim();
  if (!m.type && d.tipo) m.type = /casa/i.test(d.tipo) ? "Casa" : /rural/i.test(d.tipo) ? "Rural" : d.tipo;
  if (!m.neighborhood && d.regiao) m.neighborhood = d.regiao;
  if (!m.payment && /^(Financiamento|À vista)$/.test(d.pagamento || "")) m.payment = d.pagamento;
  if (!m.propertyId && d.imovel_codigo)
    m.propertyId = state.properties.find((p) => p.code === d.imovel_codigo)?.id || "";
  if (blank.stage === "Novo contato" && l.intent !== "Indefinido") l.stage = "Qualificado";
}

const financeOf = (leads) =>
  Object.fromEntries(
    Object.entries(Object.assign({}, ...leads.map((x) => x.dados))).filter(
      ([k, v]) => /^fin_(?!.*_(qual|opcao)$)/.test(k) && v,
    ),
  );
// ---------------------------------------------------------------- leitura
async function all(build) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build().range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}
const from = (table, columns = "*") => sb.from(table).select(columns).eq("empresa_id", company.id);
const MSG =
  "id,conversa_id,direcao,autor,tipo,texto,status,erro,criado_em,midia:conteudo->>midia_id,wa_message_id,reacao:conteudo->reaction->>emoji,reage_a:conteudo->reaction->>message_id";

// Atualiza os objetos existentes em vez de trocá-los: um formulário aberto continua válido.
function merge(list, fresh, rowOf) {
  const old = new Map(list.map((x) => [x.id, x]));
  const next = fresh.map((x) => {
    const current = old.get(x.id);
    if (!current) return x;
    const saved = snap.get(rowOf.table + x.id);
    if (saved && saved !== JSON.stringify(rowOf(current))) return current; // edição ainda não enviada
    for (const key of Object.keys(current)) if (!(key in x)) delete current[key];
    return Object.assign(current, x);
  });
  const ids = new Set(next.map((x) => x.id));
  list.forEach((x) => {
    if (!ids.has(x.id) && !snap.has(rowOf.table + x.id)) next.push(x); // criado agora, ainda não enviado
  });
  return next;
}
clientRow.table = "crm_clientes";
propertyRow.table = "imoveis";
visitRow.table = "crm_visitas";

async function load() {
  let [clients, contacts, chats, recentMsgs, botLeads, props, visits, config, numbers] =
    await Promise.all([
      all(() => from("crm_clientes").order("id")),
      all(() => from("contatos", "id,wa_id,nome,dados,criado_em,cliente_id").order("id")),
      all(() =>
        from(
          "conversas",
          "id,contato_id,status,ultima_mensagem,ultima_mensagem_em,ultima_entrada_em,nao_lidas,criado_em",
        ).order("id"),
      ),
      from("mensagens", MSG).order("criado_em", { ascending: false }).limit(500),
      all(() => from("leads", "id,contato_id,dados,criado_em").order("id")),
      all(() => from("imoveis").order("id")),
      all(() => from("crm_visitas").order("id")),
      sb.from("crm_config").select("dados").eq("empresa_id", company.id).maybeSingle(),
      from("canais_whatsapp", "id,tipo,nome,numero_exibicao,ativo,erro,sincronizado_em,phone_number_id,waba_id"),
    ]);
  for (const r of [recentMsgs, config, numbers]) if (r.error) throw r.error;
  channel = numbers.data.find((c) => c.ativo && c.tipo !== "instagram") || null;
  // A Meta mostra celular do Brasil sem o nono dígito
  if (channel) channel.numero_exibicao = (channel.numero_exibicao || "").replace(/^\+55 (\d{2}) ([6-9]\d{3})-?(\d{4})$/, "+55 $1 9$2-$3");
  insta = numbers.data.find((c) => c.ativo && c.tipo === "instagram") || null;
  const instaContacts = new Map(
    contacts.filter((c) => isInsta(c.wa_id)).map((c) => [c.id, c.dados?.instagram || ""]),
  );

  // Uma ficha pode ter mais de um contato: a mesma pessoa no WhatsApp e no Instagram.
  // Quem junta é o banco (crm_unir), por telefone, e-mail ou CPF iguais.
  // Contato novo no WhatsApp: liga ao cliente com o mesmo telefone ou cria a ficha
  const linked = new Set(clients.map((c) => c.contato_id).filter(Boolean));
  const fresh = contacts.filter((c) => !c.cliente_id && !linked.has(c.id));
  if (fresh.length) {
    const create = [];
    for (const c of fresh) {
      const match = clients.find(
        (x) => !x.contato_id && phoneKey(x.telefone) && phoneKey(x.telefone) === phoneKey(c.wa_id),
      );
      if (match) {
        const { error } = await sb
          .from("crm_clientes")
          .update({ contato_id: c.id })
          .eq("id", match.id);
        if (error) throw error;
        match.contato_id = c.id;
      } else
        create.push({
          empresa_id: company.id,
          contato_id: c.id,
          nome: c.nome || formatPhone(c.wa_id) || "Cliente do Instagram",
          telefone: formatPhone(c.wa_id) || null,
          dados: { channel: isInsta(c.wa_id) ? "instagram" : "whatsapp" },
        });
    }
    if (create.length) {
      const { error } = await sb
        .from("crm_clientes")
        .upsert(create, { onConflict: "empresa_id,contato_id", ignoreDuplicates: true });
      if (error) throw error;
    }
    clients = await all(() => from("crm_clientes").order("id"));
  }

  if (config.data) {
    for (const key of ["sources", "followupDays", "calendarSettings"])
      if (config.data.dados[key]) state[key] = config.data.dados[key];
    snap.set("crm_config", JSON.stringify(configRow()));
  }

  state.properties = merge(state.properties, props.map(propertyFrom), propertyRow).sort((a, b) =>
    String(b.code).localeCompare(String(a.code), "pt-BR", { numeric: true }),
  );
  // Retrato da linha como está no banco: se o CRM a normalizar, não regrava sem motivo.
  state.properties.forEach((p) => remember(propertyRow, p, props));

  const chatsBy = groupBy(chats, (c) => c.contato_id),
    msgsBy = groupBy(recentMsgs.data, (m) => m.conversa_id),
    leadsBy = groupBy(botLeads, (x) => x.contato_id),
    contactsBy = groupBy(contacts.filter((c) => c.cliente_id), (c) => c.cliente_id),
    botOf = (l) =>
      l.contactIds.flatMap((id) => leadsBy.get(id) || []).sort((a, b) => a.criado_em.localeCompare(b.criado_em));
  const next = clients.map((row) => {
    const l = clientFrom(row);
    l.contactIds = [...new Set([...l.contactIds, ...(contactsBy.get(row.id) || []).map((c) => c.id)])];
    const channelOf = (c) => (instaContacts.has(c.contato_id) ? "instagram" : "whatsapp"),
      own = l.contactIds
        .flatMap((id) => chatsBy.get(id) || [])
        .sort((a, b) =>
          (b.ultima_mensagem_em || b.criado_em).localeCompare(a.ultima_mensagem_em || a.criado_em),
        );
    // Vale a conversa mais recente, mas uma que espera o corretor vem antes
    const chat = own.find((c) => c.status === "aguardando") || own[0];
    l.chats = own.map((c) => ({ id: c.id, channel: channelOf(c), status: c.status, windowAt: c.ultima_entrada_em }));
    if (chat) {
      l.chatId = chat.id;
      l.chatChannel = channelOf(chat);
      l.instaUser = l.contactIds.map((id) => instaContacts.get(id)).find(Boolean) || "";
      l.chatStatus = chat.status;
      l.ai = chat.status === "bot";
      l.handoff = chat.status === "aguardando";
      l.windowAt = chat.ultima_entrada_em;
      l.lastInbound = chat.ultima_entrada_em || chat.criado_em;
      const msgs = own.flatMap((c) => (msgsBy.get(c.id) || []).map(messageFrom(channelOf(c))));
      const known = new Set(msgs.map((m) => m.id));
      // Conversa aberta antes pode ter histórico mais antigo que o lote recente
      const older =
        state.leads.find((x) => x.id === l.id)?.messages.filter((m) => m.id && !known.has(m.id)) || [];
      if (!msgs.length && !older.length && chat.ultima_mensagem)
        msgs.push({
          from: "human",
          text: chat.ultima_mensagem,
          at: chat.ultima_mensagem_em,
          time: clock(chat.ultima_mensagem_em),
          channel: l.chatChannel,
          preview: true,
        });
      l.messages = foldReactions(sortMessages([...l.messages, ...older, ...msgs]));
      const lastNote = l.messages.filter((m) => m.note).at(-1)?.at;
      l.updated = Date.parse(
        [chat.ultima_mensagem_em || chat.criado_em, lastNote || ""].sort().at(-1),
      );
      if (lastNote > l.lastInbound && l.messages.findLast((m) => m.from === "client")?.note)
        l.lastInbound = lastNote;
      // Cliente respondeu depois do último retorno: a contagem recomeça
      if (l.followBase && l.lastInbound > l.followBase) l.followups = [];
    }
    memory(l);
    // Dados da simulação ficam no lead do robô: aqui só aparecem, não são copiados para a ficha
    const bot = botOf(l);
    l.leadId = bot.at(-1)?.id || "";
    l.finance = financeOf(bot);
    return l;
  });
  state.leads = merge(state.leads, next, clientRow);
  state.leads.forEach((l) => remember(clientRow, l, clients));
  state.leads.forEach((l) => {
    const bot = botOf(l);
    const newest = bot.at(-1);
    if (newest && newest.criado_em > (l.botLeadAt || "")) {
      fillFromBot(l, newest.dados || {});
      l.botLeadAt = newest.criado_em;
    }
  });

  state.appointments = merge(state.appointments, visits.map(visitFrom), visitRow);
  state.appointments.forEach((a) => remember(visitRow, a, visits));
}
function remember(rowOf, item, dbRows) {
  const key = rowOf.table + item.id;
  if (dbRows.some((r) => r.id === item.id) && !dirty.has(key))
    snap.set(key, JSON.stringify(rowOf(item)));
}
const sortMessages = (list) => list.sort((a, b) => (a.at || "").localeCompare(b.at || ""));

// ---------------------------------------------------------------- gravação
const dirty = new Set();
let timer,
  busy = null,
  failed = false;
function save() {
  if (!ready) return;
  clearTimeout(timer);
  for (const [rowOf, list] of tables())
    for (const x of list)
      if (snap.get(rowOf.table + x.id) !== JSON.stringify(rowOf(x))) dirty.add(rowOf.table + x.id);
  if (snap.get("crm_config") !== JSON.stringify(configRow())) dirty.add("crm_config");
  if (dirty.size) timer = setTimeout(push, 250);
}
const tables = () => [
  [propertyRow, state.properties],
  [clientRow, state.leads],
  [visitRow, state.appointments],
];
async function push() {
  if (busy) await busy;
  clearTimeout(timer);
  busy = (async () => {
    const write = async (table, pairs, options) => {
      if (!pairs.length) return;
      const { error } = await sb.from(table).upsert(
        pairs.map((p) => p.row),
        options,
      );
      if (error) throw error;
      for (const { key, row } of pairs) {
        snap.set(key, JSON.stringify(row));
        dirty.delete(key);
      }
    };
    for (const [rowOf, list] of tables())
      await write(
        rowOf.table,
        list
          .filter((x) => dirty.has(rowOf.table + x.id))
          .map((x) => ({ key: rowOf.table + x.id, row: rowOf(x) })),
      );
    if (dirty.has("crm_config")) await write("crm_config", [{ key: "crm_config", row: configRow() }]);
    if (failed) notify("status", "Alterações sincronizadas.");
    failed = false;
  })();
  try {
    await busy;
    return true;
  } catch (e) {
    const first = !failed;
    failed = true;
    if (first) notify("status", friendly(e, "Não consegui salvar. Vou tentar de novo."));
    timer = setTimeout(push, 8000);
    return false;
  } finally {
    busy = null;
  }
}
let pulling = null,
  again = false;
function pull() {
  if (pulling) {
    again = true;
    return pulling;
  }
  pulling = (async () => {
    do {
      again = false;
      if (dirty.size) await push();
      await load();
      save();
      notify("data");
    } while (again);
  })()
    .catch((e) => notify("status", friendly(e, "Não consegui atualizar os dados.")))
    .finally(() => (pulling = null));
  return pulling;
}
let pullTimer;
const pullSoon = () => {
  clearTimeout(pullTimer);
  pullTimer = setTimeout(pull, 600);
};

// Apaga de verdade no banco antes de tirar da tela.
async function remove(kind, id) {
  if (busy) await busy.catch(() => {});
  if (pulling) await pulling;
  const l = kind === "lead" && state.leads.find((x) => x.id === id);
  const [table, target] =
    kind === "lead"
      ? l.contactIds.length
        ? ["contatos", l.contactIds] // leva junto a ficha, as conversas e as visitas
        : ["crm_clientes", [id]]
      : ["imoveis", [id]];
  const { error } = await sb.from(table).delete().in("id", target);
  if (error) throw new Error(friendly(error, "Não consegui excluir."));
  const prefix = { lead: "crm_clientes", property: "imoveis" }[kind];
  snap.delete(prefix + id);
  dirty.delete(prefix + id);
  for (const a of state.appointments)
    if (kind === "lead" && a.leadId === id) {
      snap.delete("crm_visitas" + a.id);
      dirty.delete("crm_visitas" + a.id);
    }
}

// ---------------------------------------------------------------- WhatsApp
const windowOpen = (c) => !!c.windowAt && Date.now() - Date.parse(c.windowAt) < JANELA;
// Conversa aberta do cliente naquele canal em que ainda dá para responder
const chatFor = (l, ch = l.chatChannel) =>
  (ch === "instagram" ? insta && !insta.erro : channel) &&
  (l.chats || []).find((c) => c.channel === ch && c.status !== "encerrada" && windowOpen(c));
const canSend = (l, ch) => !!chatFor(l, ch);
async function call(name, options, fallback = "Não consegui falar com o WhatsApp. Confira a internet.") {
  const { data, error } = await sb.functions.invoke(name, options);
  if (!error) return data;
  let detail = "",
    code = "";
  try {
    const body = await error.context.json();
    detail = body.mensagem || body.erro;
    code = body.erro;
  } catch {}
  throw Object.assign(new Error(detail || fallback), { code });
}
async function send(l, text, ch) {
  const chat = chatFor(l, ch);
  try {
    await call("enviar-mensagem", { body: { conversa_id: chat.id, texto: text } });
    chat.status = "humano";
  } finally {
    pullSoon();
  }
}
// Ao devolver, o robô já responde se o cliente ficou esperando. Devolve true nesse caso.
async function setBot(l, on) {
  let answering = false;
  if (on) answering = (await robot("retomar", { conversa_id: l.chatId })).respondendo;
  else {
    const { error } = await sb.from("conversas").update({ status: "humano" }).eq("id", l.chatId);
    if (error) throw new Error(friendly(error, "Não consegui alterar o robô."));
  }
  l.ai = on;
  l.handoff = false;
  l.chatStatus = on ? "bot" : "humano";
  return answering;
}
async function openThread(l) {
  if (l) readAlerts(l.id);
  const chats = l?.chats || [];
  if (!chats.length) return;
  for (const c of chats) sb.rpc("marcar_lida", { p_conversa: c.id }).then(() => {});
  const { data } = await sb
    .from("mensagens")
    .select(MSG)
    .in(
      "conversa_id",
      chats.map((c) => c.id),
    )
    .order("criado_em", { ascending: false })
    .limit(300);
  if (!data) return;
  const ids = new Set(data.map((m) => m.id));
  const before = l.messages.length;
  l.messages = foldReactions(sortMessages([
    ...l.messages.filter((m) => !m.preview && !ids.has(m.id)),
    ...data.map((m) => messageFrom(chats.find((c) => c.id === m.conversa_id)?.channel || "whatsapp")(m)),
  ]));
  if (l.messages.length !== before) notify("data");
}
async function media(id) {
  const { data } = await sb.auth.getSession();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/midia?mensagem_id=${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${data.session?.access_token}`, apikey: SUPABASE_ANON_KEY },
  });
  if (!res.ok) throw new Error("O arquivo não está mais disponível no WhatsApp.");
  return URL.createObjectURL(await res.blob());
}
async function resized(file, max, quality) {
  const img = await createImageBitmap(file).catch(() => {
    throw new Error("Não consegui ler essa imagem. Use JPG, PNG ou WebP.");
  });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = Object.assign(document.createElement("canvas"), {
    width: Math.round(img.width * scale),
    height: Math.round(img.height * scale),
  });
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok) => canvas.toBlob(ok, "image/jpeg", quality));
}
// Ficha do imóvel lida pela IA a partir de prints
async function readPrints(files, text) {
  const prints = [];
  for (const file of files) {
    const blob = await resized(file, 1568, 0.88),
      data = await new Promise((ok, fail) => {
        const reader = new FileReader();
        reader.onload = () => ok(reader.result);
        reader.onerror = () => fail(new Error("Não consegui ler esse print."));
        reader.readAsDataURL(blob);
      });
    prints.push({ tipo: "image/jpeg", dados: data.split(",")[1] });
  }
  return (await robot("ler_imovel", { prints, texto: text })).ficha;
}
async function uploadPhoto(file) {
  const blob = await resized(file, 1600, 0.85);
  const path = `${company.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await sb.storage.from("imoveis").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw new Error(friendly(error, "Não consegui enviar a foto."));
  return sb.storage.from("imoveis").getPublicUrl(path).data.publicUrl;
}
// Leitura do anúncio e cópia das fotos: função importar-imovel
const readListing = (url) =>
  call(
    "importar-imovel",
    { body: { acao: "ler", empresa_id: company.id, url } },
    "Não consegui ler o link. Confira a internet.",
  );
const copyPhoto = async (url) =>
  (
    await call(
      "importar-imovel",
      { body: { acao: "foto", empresa_id: company.id, url } },
      "Não consegui copiar a foto.",
    )
  ).url;
// Tráfego pago: função trafego-pago. Os anúncios nascem pausados na Meta.
const ads = (acao, extra = {}) =>
  call(
    "trafego-pago",
    { body: { acao, empresa_id: company.id, ...extra } },
    "Não consegui falar com a Meta. Confira a internet e veja no Gerenciador se o anúncio chegou antes de repetir.",
  );
// Visitas no Google Agenda: função agenda-google
const calendar = (acao, extra = {}) =>
  call(
    "agenda-google",
    { body: { acao, empresa_id: company.id, ...extra } },
    "Não consegui falar com o Google Agenda. Confira a internet.",
  );
// Atendente com IA: função robo-ia
const robot = (acao, extra = {}) =>
  call(
    "robo-ia",
    { body: { acao, empresa_id: company.id, ...extra } },
    "Não consegui falar com o robô. Confira a internet.",
  );
// Relê a conversa e preenche o que falta na ficha. Devolve quantos dados entraram.
async function readClient(l) {
  const { novos } = await robot("completar_ficha", { conversa_id: l.chatId });
  if (novos) await pull();
  return novos;
}
// A mesma pessoa em duas fichas: fica a primeira, com o histórico das duas
async function join(keep, drop) {
  if (dirty.size) await push();
  const { error } = await sb.rpc("crm_unir_clientes", { p_fica: keep, p_sai: drop });
  if (error) throw new Error(friendly(error, "Não consegui unir os cadastros."));
  await pull();
}
async function saveFinance(l, finance) {
  let dados = finance;
  if (l.leadId) {
    const { data } = await sb.from("leads").select("dados").eq("id", l.leadId).maybeSingle();
    dados = { ...data?.dados, ...finance };
  }
  const { error } = l.leadId
    ? await sb.from("leads").update({ dados }).eq("id", l.leadId)
    : await sb.from("leads").upsert({
        empresa_id: company.id,
        contato_id: l.contactId,
        conversa_id: l.chatId || null,
        origem: l.channel === "instagram" ? "instagram" : "whatsapp",
        dados,
      });
  if (error) throw new Error(friendly(error, "Não consegui salvar."));
  await pull();
}
async function saveRobot(ia) {
  company.config = { ...(company.config || {}), ia: (await robot("salvar", { ia })).ia };
}
// Novo acesso da Meta para o mesmo número
const renewNumber = (token) =>
  call(
    "configurar-canal",
    {
      body: {
        empresa_id: company.id,
        phone_number_id: channel.phone_number_id,
        waba_id: channel.waba_id,
        access_token: token,
      },
    },
    "Não consegui conectar o número. Confira a internet.",
  );
// Número próprio no lugar do atual: registra na Meta, liga ao robô e desliga o antigo
async function connectNumber(f) {
  const r = await call(
    "configurar-canal",
    { body: { empresa_id: company.id, substituir: true, ...f } },
    "Não consegui conectar o número. Confira a internet.",
  );
  await pull();
  return r;
}
// Devolve { usuario } ou { escolher: [...] } quando o token alcança mais de uma conta
async function connectInsta(token, usuario) {
  const r = await robot("instagram_conectar", { token, usuario });
  if (r.usuario) await pull();
  return r;
}
async function disconnectInsta() {
  await robot("instagram_desconectar");
  await pull();
}
// Avisos no celular (Web Push), ligados aparelho por aparelho
const alertsSupported = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
async function alertsDevice() {
  if (!alertsSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) || null;
}
async function alertsOn(key) {
  if ((await Notification.requestPermission()) !== "granted")
    throw new Error("As notificações estão bloqueadas. Libere nas configurações do site no navegador.");
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const bytes = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const device =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }));
  await robot("aviso_ligar", { aparelho: device.toJSON() });
}
async function alertsOff() {
  const device = await alertsDevice();
  if (!device) return;
  await robot("aviso_desligar", { endpoint: device.endpoint });
  await device.unsubscribe();
}
// Avisos lidos saem da barra do celular, e o número do ícone acompanha.
// Sem id: limpa só os avisos gerais, que não são de um cliente.
async function readAlerts(id = "") {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg) return;
    const list = await reg.getNotifications();
    list.filter((n) => (n.data?.cliente || "") === id).forEach((n) => n.close());
    const left = list.filter((n) => (n.data?.cliente || "") !== id).length;
    await (left ? navigator.setAppBadge?.(left) : navigator.clearAppBadge?.());
  } catch {}
}
const ownPhoto = (url) => url.startsWith(`${SUPABASE_URL}/storage/`);
const nextCode = () =>
  String(Math.max(0, ...state.properties.map((p) => parseInt(p.code) || 0)) + 1);

// ---------------------------------------------------------------- sessão
function friendly(e, fallback) {
  const text = String(e?.message || e);
  if (/crm_|schema cache/i.test(text) && /find|exist/i.test(text))
    return "Falta criar as tabelas do CRM: rode o arquivo supabase/crm.sql no Supabase.";
  if (/duplicate key.*codigo/i.test(text)) return "Já existe um imóvel com esse código.";
  if (/Invalid login credentials/i.test(text)) return "E-mail ou senha incorretos.";
  if (/Email not confirmed/i.test(text)) return "Confirme o e-mail da conta antes de entrar.";
  if (/rate limit|too many/i.test(text)) return "Muitas tentativas. Aguarde um minuto.";
  if (/fetch|network/i.test(text)) return "Sem conexão com a internet.";
  return fallback;
}
async function connect(listener) {
  notify = listener;
  const { createClient } = await import("./vendor/supabase.js");
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data } = await sb.auth.getSession();
  sb.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT" && ready) location.reload();
  });
  return data.session;
}
async function signIn(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendly(error, "Não consegui entrar. Tente de novo."));
}
async function signOut() {
  if (dirty.size && !(await push())) throw new Error("Há alterações não salvas. Confira a internet.");
  ready = false;
  await alertsOff().catch(() => {}); // aparelho sem login não recebe mais avisos
  await sb.auth.signOut({ scope: "local" });
  location.reload();
}
// Carrega os dados da empresa. Lança erro com texto pronto para a tela.
async function start() {
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) throw new Error("Sua sessão expirou. Entre de novo.");
  account = auth.user.email;
  const { data, error } = await sb
    .from("membros")
    .select("papel, empresas(id, nome, segmento, config)")
    .eq("user_id", auth.user.id);
  if (error) throw new Error(friendly(error, "Não consegui abrir sua empresa."));
  const list = data.map((m) => m.empresas).filter((e) => e?.segmento === "imobiliario");
  if (!list.length)
    throw new Error("Esta conta não tem uma empresa imobiliária no Cotidiana Atende. Crie por lá.");
  company = list.find((e) => /rodrigo/i.test(e.nome)) || list[0];
  setSite(company.config?.site);
  useRemote(save);
  try {
    await load();
  } catch (e) {
    throw new Error(friendly(e, "Não consegui carregar os dados. Tente de novo."));
  }
  ready = true;
  save();
  const filter = `empresa_id=eq.${company.id}`;
  const live = sb.channel("crm");
  for (const table of ["conversas", "mensagens", "leads", "crm_clientes", "crm_visitas"])
    live.on("postgres_changes", { event: "*", schema: "public", table, filter }, pullSoon);
  let online = false;
  live.subscribe((status) => (online = status === "SUBSCRIBED"));
  document.addEventListener("visibilitychange", () => document.hidden || pullSoon());
  addEventListener("online", pullSoon);
  addEventListener("beforeunload", (e) => dirty.size && e.preventDefault());
  // Reserva para quando o tempo real cair
  setInterval(() => document.hidden || online || pullSoon(), 60000);
}

export default {
  calendar,
  configured,
  connect,
  signIn,
  signOut,
  start,
  pull,
  remove,
  send,
  canSend,
  setBot,
  join,
  ads,
  openThread,
  media,
  uploadPhoto,
  readListing,
  copyPhoto,
  ownPhoto,
  nextCode,
  robot,
  readPrints,
  readClient,
  saveFinance,
  saveRobot,
  renewNumber,
  connectNumber,
  connectInsta,
  disconnectInsta,
  get insta() {
    return insta;
  },
  alertsSupported,
  alertsDevice,
  readAlerts,
  alertsOn,
  alertsOff,
  get company() {
    return company;
  },
  get account() {
    return account;
  },
  get channel() {
    return channel;
  },
  get unsaved() {
    return dirty.size;
  },
};
export { foldReactions, financeOf, phoneKey, formatPhone, propertyFrom, clientFrom, fillFromBot };
