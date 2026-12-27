// Lê as características e as fotos de um anúncio de imóvel, a partir do HTML da página ou
// de um texto colado. Sem rede e sem dependências: roda no navegador e na Edge Function.
// A cópia usada pela função fica em supabase/functions/importar-imovel/extrair.js.

const plain = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const UFS =
  "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO";
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", sup2: "²", ordm: "º", ordf: "ª" };
const codePoint = (n) => (n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "");
const decode = (s) =>
  String(s ?? "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => codePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => codePoint(+d))
    .replace(/&(\w+);/g, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
const squeeze = (s) => decode(s).replace(/\s+/g, " ").trim();

// ---------------------------------------------------------------- números
function number(raw) {
  const s = String(raw ?? "").trim();
  if (typeof raw === "number") return raw;
  if (/^\d+\.\d{1,2}$/.test(s)) return Number(s); // 1200000.00
  return Number(s.replace(/\.(?=\d{3})/g, "").replace(",", ".")) || 0;
}
const MONEY = /(\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\d+(?:,\d{1,2})?)\s*(milh[oõ]es|milh[aã]o|mi\b|mil\b|k\b)?/i;
function money(text) {
  const m = String(text).match(MONEY);
  if (!m) return 0;
  const unit = plain(m[2]);
  const value = number(m[1]) * (unit.startsWith("mi") && unit !== "mil" ? 1e6 : unit ? 1e3 : 1);
  return Math.round(value);
}
function findPrice(text) {
  const t = text.replace(/\u00a0/g, " ");
  const pattern = new RegExp(
    `(R\\$\\s*|(?:valor|pre[cç]o|por apenas|investimento|aluguel|venda)\\s*(?:de|do im[oó]vel|total)?\\s*:?\\s*)${MONEY.source}`,
    "gi",
  );
  for (const m of t.matchAll(pattern)) {
    const before = plain(t.slice(Math.max(0, m.index - 28), m.index)),
      after = t.slice(m.index + m[0].length, m.index + m[0].length + 8);
    if (/(condom\w*|cond\.?|iptu|parcelas?|entrada|taxa|sinal|renda|m²|m2|caucao|seguro|de)[\s:(de]*$/.test(before))
      continue;
    if (/^\s*(\/|por)?\s*(m²|m2|metros|quartos|vagas)/i.test(after)) continue;
    const value = money(m[0].slice(m[1].length));
    if (value >= 100) return value;
  }
  return 0;
}
const feeOf = (text, label) => {
  const m = text.match(new RegExp(`${label}[^\\dR\\n]{0,20}R\\$\\s*([\\d.]+(?:,\\d{2})?)`, "i"));
  return m ? Math.round(number(m[1])) : 0;
};

// Anúncios escrevem "3 quartos" ou "Quartos 3". Cada sequência é lida na ordem em que
// começa, para "480 m² Área total 272 m² Área construída" não trocar os valores.
function pairs(text, value, label, gap) {
  const tokens = [];
  for (const m of text.matchAll(new RegExp(`(${value})|(${label})`, "gi")))
    tokens.push({ v: m[1], l: m[1] ? "" : plain(m[0]), at: m.index, end: m.index + m[0].length });
  const found = [];
  let run = [];
  const flush = () => {
    for (let i = 0; i + 1 < run.length; i++) {
      const [a, b] = [run[i], run[i + 1]];
      if (!!a.v === !!b.v || !!a.v !== !!run[0].v) continue;
      found.push(a.v ? [b.l, a.v] : [a.l, b.v]);
      i++;
    }
    run = [];
  };
  for (const token of tokens) {
    if (run.length && token.at - run.at(-1).end > gap) flush();
    run.push(token);
  }
  flush();
  return found;
}
const WORDS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6 };
function rooms(text) {
  const t = text.replace(
    /(^|[^\p{L}])(uma?|dois|duas|tr[eê]s|quatro|cinco|seis)(?=\s+(?:quarto|dorm|su[ií]te|banheiro|vaga))/giu,
    (_, a, w) => a + WORDS[plain(w)],
  );
  const out = {};
  const list = pairs(
    t,
    "(?<![\\d.,/])\\d{1,2}(?![\\d.,/]|\\s*(?:m²|m2|%|h\\b))",
    "quartos?|dormit[oó]rios?|dorms?\\b|qtos?\\b|su[ií]tes?|banheiros?|vagas?|garage[mn]s?",
    12,
  );
  for (const [label, value] of list) {
    const key = /^(quarto|dorm|qto)/.test(label)
      ? "beds"
      : label.startsWith("suite")
        ? "suites"
        : label.startsWith("banheiro")
          ? "baths"
          : "parking";
    if (+value > 0) out[key] ??= +value;
  }
  return out;
}
function areas(text) {
  const out = {};
  const list = pairs(
    text,
    "\\d[\\d.]*(?:,\\d+)?\\s*(?:m²|m2|mts?²?|metros quadrados)(?!\\w)",
    "[aá]rea\\s*(?:total|constru[ií]da|[uú]til|privativa|do terreno|terreno)|terreno|constru[ií]da|[uú]til|privativa",
    18,
  );
  for (const [label, value] of list) {
    const size = number(value.match(/[\d.,]+/)[0]);
    const key = /terreno|total/.test(label) ? "land" : "built";
    if (size >= 5) out[key] ??= size;
  }
  const any = text.match(/(\d[\d.]*(?:,\d+)?)\s*(?:m²|m2|metros quadrados)(?!\w)/i);
  if (!out.built && !out.land && any && !/R\$\s*[\d.,]*$/.test(text.slice(0, any.index)))
    out.built = number(any[1]);
  return out;
}

// ---------------------------------------------------------------- classificação
const TYPES = [
  ["Kitnet", /\b(kitnet|kitinete|quitinete|studio|stúdio|loft)\b/],
  ["Sobrado", /\bsobrados?\b/],
  ["Apartamento", /\b(apartamentos?|aptos?|ape|flat|cobertura|duplex)\b/],
  ["Terreno", /\b(terrenos?|lotes?|loteamento)\b/],
  ["Rural", /\b(chacaras?|sitios?|fazendas?|rural|rurais|haras)\b/],
  ["Comercial", /\b(comercial|comerciais|sala|salao|loja|galpao|galpoes|barracao|predio|ponto)\b/],
  ["Casa", /\b(casas?|edicula|residencia)\b/],
];
// Vale o tipo citado primeiro: "Casa com sala ampla" é casa; "Chácara Cachoeira" é bairro.
function kindOf(...texts) {
  for (const text of texts) {
    const t = plain(text).replace(/[-_/]+/g, " ");
    let best = null;
    for (const [name, pattern] of TYPES) {
      const at = t.search(pattern);
      if (at >= 0 && (!best || at < best.at)) best = { name, at };
    }
    if (best) return best.name;
  }
  return "";
}
function goalOf(...texts) {
  for (const text of texts) {
    const t = plain(text).replace(/[-_/]+/g, " ");
    const at = (p) => {
      const i = t.search(p);
      return i < 0 ? Infinity : i;
    };
    const short = at(/\b(temporada|diarias?|por noite)\b/),
      rent = at(/\b(aluguel|alugar|aluga|alugo|locacao|para locar)\b/),
      sale = at(/\b(venda|vende|vendo|vender|comprar|compra)\b/);
    if (Math.min(short, rent, sale) === Infinity) continue;
    return short <= rent && short <= sale ? "Temporada" : rent < sale ? "Locação anual" : "Comprar";
  }
  return "";
}
const NAME = "[A-ZÀ-Ý][\\p{L}\\d.'’ªº ]{1,48}?";
function placeOf(text) {
  for (const line of text.split("\n")) {
    const m = line.match(
      new RegExp(`(${NAME})\\s*[,–—-]\\s*(${NAME})\\s*(?:[,/–—-]|\\s)\\s*\\(?(${UFS})\\b(?![\\p{L}])`, "u"),
    );
    if (!m) continue;
    const neighborhood = m[1]
      .split(/\s(?:em|no|na|bairro|localizad[oa] (?:em|no|na))\s(?=[A-ZÀ-Ý])/u)
      .at(-1)
      .replace(/^(?:Bairro|Localização|Endereço)\s+/i, "")
      .trim();
    return { neighborhood, city: m[2].trim(), uf: m[3] };
  }
  const city = text.match(new RegExp(`(${NAME})\\s*[/–—-]\\s*(${UFS})\\b(?![\\p{L}])`, "u"));
  const known = !city && CITIES.find((c) => new RegExp(`(?:^|\\bem |\\bde |[-–/,|(\\n] ?)${c}(?!\\p{L})`, "iu").test(text));
  const area =
    text.match(/bairro\s*:?\s*([A-ZÀ-Ý][\p{L}\d.'’ ]{2,40})/iu) ||
    text.match(/\s(?:no|na) ((?:(?:Jardim|Jd\.?|Vila|Parque|Pq\.?|Residencial|Res\.?|Portal|Núcleo) )?\p{Lu}[\p{L}'’]+(?: (?:d[aeo]s? )?\p{Lu}[\p{L}'’]+){0,3})/u);
  return {
    neighborhood: area ? area[1].trim() : "",
    city: city ? city[1].split(/\s(?:em|no|na)\s(?=[A-ZÀ-Ý])/u).at(-1).trim() : known || "",
    uf: city ? city[2] : "",
  };
}
const CITIES = [
  "Campo Grande",
  "Dourados",
  "Três Lagoas",
  "Corumbá",
  "Ponta Porã",
  "Naviraí",
  "Nova Andradina",
  "Aquidauana",
  "Sidrolândia",
  "Maracaju",
  "Coxim",
  "Terenos",
  "Ribas do Rio Pardo",
  "São Gabriel do Oeste",
  "Itapoá",
  "Joinville",
  "Garuva",
];
const AMENITIES = [
  ["Piscina", /\bpiscina\b/],
  ["Churrasqueira", /\bchurrasqueira\b/],
  ["Área gourmet", /\b(area|espaco|varanda) gourmet\b/],
  ["Varanda", /\b(varanda|sacada)\b/],
  ["Quintal", /\bquintal\b/],
  ["Edícula", /\bedicula\b/],
  ["Closet", /\bcloset\b/],
  ["Escritório", /\bescritorio\b/],
  ["Despensa", /\bdespensa\b/],
  ["Lavanderia", /\blavanderia\b/],
  ["Móveis planejados", /\b(moveis|armarios) planejados\b/],
  ["Mobiliado", /\bmobiliad[oa]\b/],
  ["Ar-condicionado", /\bar[ -]condicionado\b/],
  ["Energia solar", /\b(energia solar|placas? solar(es)?)\b/],
  ["Elevador", /\belevador\b/],
  ["Academia", /\bacademia\b/],
  ["Portaria", /\bportaria\b/],
  ["Portão elétrico", /\bportao eletr(ico|onico)\b/],
  ["Cerca elétrica", /\bcerca eletrica\b/],
  ["Câmeras de segurança", /\bcameras\b/],
  ["Aceita financiamento", /\b(aceita|aprovad[oa] para|pronto para) financia\w*/],
  ["Aceita permuta", /\baceita (permuta|troca)\b/],
];

// O robô envia a descrição ao cliente: contato de quem anunciou não pode ir junto.
export function cleanDescription(raw) {
  return decode(raw)
    .replace(/<br\s*\/?>|<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/https?:\/\/\S+|www\.\S+/gi, "")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "")
    .replace(/(^|\s)@[\w.]{3,}/g, "$1")
    .replace(/#[\p{L}\d_]+/gu, "")
    .replace(/(?:\+?55\s*)?\(?\b\d{2}\)?[\s.-]*9?\s?\d{4}[\s.-]?\d{4}\b/g, "")
    .replace(/\bCRECI\b[^\n,.;]{0,25}/gi, "")
    .split("\n")
    .map((l) => l.replace(/[ \t\u00a0]+/g, " ").replace(/( ?,)+(?= ?[,.]| ou\b)/g, "").trim())
    .filter((l) => /[\p{L}\d]/u.test(l) && !/^(whats(app)?|fone|tel(efone)?|contato|ligue|e-?mail)\b.{0,12}$/i.test(l))
    .join("\n")
    .slice(0, 1500)
    .trim();
}

/** O que o texto já diz, nos campos da ficha completa. */
export function lerDetalhes(text) {
  const r = rooms(text), a = areas(text), flat = plain(text);
  const tem = AMENITIES.filter(([, p]) => p.test(flat)).map(([n]) => n);
  const d = {
    suites: r.suites,
    parking: r.parking || +(flat.match(/(\d+) carros?\b/)?.[1] || 0) || (/\bgaragem\b/.test(flat) ? 1 : 0),
    landArea: a.land && a.land !== a.built ? a.land : 0,
    condoFee: feeOf(text, "cond(?:om[ií]nio|\\.)?"),
    iptu: feeOf(text, "IPTU"),
    furnished: /\bsemi-?mobiliad[oa]\b/.test(flat) ? "Semimobiliado" : tem.includes("Mobiliado") ? "Mobiliado" : "",
    financing: tem.includes("Aceita financiamento") && !/nao aceita financia/.test(flat) ? "Sim" : "",
    mcmv: /minha casa,? minha vida/.test(flat) ? "Sim" : "",
    trade: tem.includes("Aceita permuta") && !/nao aceita (permuta|troca)/.test(flat) ? "Sim" : "",
    features: tem.filter((n) => !["Mobiliado", "Aceita financiamento", "Aceita permuta", "Portaria"].includes(n)),
  };
  return Object.fromEntries(Object.entries(d).filter(([, v]) => v && !(Array.isArray(v) && !v.length)));
}

function build({ title, head, url, text, description, ld = {} }) {
  const all = `${head}\n${text}`,
    r = { ...rooms(text), ...rooms(head) },
    a = { ...areas(text), ...areas(head) },
    where = placeOf(head),
    body = where.city ? where : placeOf(text),
    type = kindOf(title, head, url, text) || "Casa",
    intent = goalOf(title, head, url, text) || "Comprar";
  const about = cleanDescription(description),
    said = plain(about),
    flat = plain(all),
    extras = [
      r.suites && `${r.suites} ${r.suites === 1 ? "suíte" : "suítes"}`,
      r.parking && `${r.parking} ${r.parking === 1 ? "vaga" : "vagas"}`,
      a.land && a.built && a.land !== a.built && `${/Casa|Sobrado/.test(type) ? "Terreno" : "Área total"} ${a.land.toLocaleString("pt-BR")} m²`,
      ...AMENITIES.filter(([, p]) => p.test(flat)).map(([name]) => name),
    ].filter((x) => x && !said.includes(plain(x)));
  const fees = [
    ["Condomínio", feeOf(all, "cond(?:om[ií]nio|\\.)?")],
    ["IPTU", feeOf(all, "IPTU")],
  ]
    .filter(([, v]) => v)
    .map(([n, v]) => `${n}: R$ ${v.toLocaleString("pt-BR")}`);
  const notes = [about, extras.join(" · "), fees.join(" · ")]
    .filter(Boolean)
    .join("\n\n");
  const land = type === "Terreno" || type === "Rural";
  let name = squeeze(title).slice(0, 120);
  if (name === name.toUpperCase())
    name = name.toLowerCase().replace(/(^|\s)(?!(?:de|da|do|das|dos|e|em|no|na|à|a|com|para)\s)\p{L}/gu, (c) => c.toUpperCase());
  return {
    title: name,
    type,
    intent,
    price: Math.round(number(ld.price)) || findPrice(head) || findPrice(text),
    city: ld.city || body.city,
    neighborhood: ld.neighborhood || body.neighborhood,
    beds: land ? 0 : number(ld.beds) || r.beds || 0,
    baths: land ? 0 : number(ld.baths) || r.baths || 0,
    area: Math.round((land ? a.land || a.built : a.built || number(ld.area) || a.land) || 0),
    notes,
    uf: body.uf || "",
    details: lerDetalhes(all),
  };
}

// ---------------------------------------------------------------- texto colado
export function extrairTexto(raw) {
  const text = decode(raw).replace(/\r/g, "").trim(),
    lines = text.split("\n").map((l) => l.trim());
  const clean = (l) => l.replace(/[^\p{L}\p{N}\s,.\-–/²()º$]/gu, "").replace(/\s+/g, " ").trim();
  const first = lines.map(clean).find((l) => l.length > 5) || "";
  const f = build({ title: first, head: "", url: "", text, description: text });
  // Legenda longa demais não serve de título
  if (first.length > 70)
    f.title = [
      f.type,
      f.beds && `${f.beds} ${f.beds === 1 ? "quarto" : "quartos"}`,
      f.neighborhood || f.city,
    ]
      .filter(Boolean)
      .join(" · ");
  return f;
}

// ---------------------------------------------------------------- página
function jsonLd(html) {
  const out = { images: [] };
  const take = (key, value) => {
    if (value && typeof value !== "object" && !out[key]) out[key] = value;
  };
  const image = (v) =>
    [v].flat().forEach((i) => {
      const src = typeof i === "string" ? i : i?.contentUrl || i?.url;
      if (typeof src === "string") out.images.push(src);
    });
  const walk = (node, depth = 0) => {
    if (!node || typeof node !== "object" || depth > 8) return;
    if (Array.isArray(node)) return node.forEach((x) => walk(x, depth + 1));
    const type = [node["@type"] || (node.price ? "Offer" : "")].flat().join(" ");
    if (/Breadcrumb|Organization|WebSite|SearchAction|ItemList|LocalBusiness|Person/.test(type)) return;
    if (/Product|Residence|Apartment|House|RealEstateListing|Accommodation|Offer|Place|Room|Land/.test(type)) {
      take("title", node.name);
      take("description", node.description);
      image(node.image || node.photo || []);
      take("price", node.price || node.lowPrice);
      take("beds", node.numberOfBedrooms || node.numberOfRooms?.value || node.numberOfRooms);
      take("baths", node.numberOfBathroomsTotal || node.numberOfFullBathrooms);
      take("area", node.floorSize?.value);
      take("city", node.address?.addressLocality);
      take("neighborhood", node.address?.addressNeighborhood);
    }
    for (const [key, v] of Object.entries(node))
      if (!/similar|related|seller|broker|agent|review/i.test(key)) walk(v, depth + 1);
  };
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      walk(JSON.parse(m[1].trim()));
    } catch {}
  }
  return out;
}
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"));
  return m ? decode(m[2] ?? m[3]) : "";
};
function metas(html) {
  const out = {};
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const name = (attr(tag, "property") || attr(tag, "name") || attr(tag, "itemprop")).toLowerCase();
    if (name) out[name] ??= attr(tag, "content");
  }
  return out;
}
function visible(html) {
  return decode(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<head\b[\s\S]*?<\/head>|<title\b[\s\S]*?<\/title>/gi, " ")
      .replace(/<(script|style|noscript|svg|template|nav|footer|select|form)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr|\/section|\/dd|\/dt|\/article)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ ?\n[ \n]*/g, "\n")
    .trim();
}
const RELATED =
  /(im[oó]veis|an[uú]ncios|ofertas|outros|outras op[cç][oõ]es|veja)\s+(semelhantes|similares|relacionad|parecid|tamb[eé]m|que voc[eê]|im[oó]veis|recomendad)|voc[eê] (tamb[eé]m )?pode(r[aá])? (gostar|se interessar)/i;

const JUNK =
  /logo|icon|avatar|sprite|banner|favicon|placeholder|footer|header|whatsapp|badge|selo|profile|perfil|corretor|agente|loading|blank|pixel|captcha|maps?\b|\.svg|\.gif|hero-/i;
// JSON embutido escapa barras, aspas e acentos: https:\/\/, \", \u00e7
const unescape = (html) =>
  decode(html)
    .replace(/\\+u([0-9a-f]{4})/gi, (_, h) => codePoint(parseInt(h, 16)))
    .replace(/\\+\//g, "/")
    .replace(/\\+"/g, '"');
const PORTAL =
  /simul(e|ador|a[cç])|parcelas|cookies?|lgpd|privacidade|termos de uso|n[aã]o se responsabiliza|javascript|cadastre|newsletter|milhares de|seu sonho|anuncie|https?:\/\/|function|className/i;
// Muitos portais guardam a descrição só no JSON que monta a página
function hiddenDescription(raw) {
  const about = /\b(casa|im[oó]vel|apartamento|terreno|lote|sobrado|quartos?|su[ií]tes?|sala|cozinha|garagem|bairro|localiza\w*|[aá]rea|quintal|banheiros?)\b/gi;
  let best = "",
    top = 3;
  for (const pattern of [/"((?:[^"\\]|\\.){90,4000})"/g, /:T[0-9a-f]+,((?:(?!\n?[0-9a-f]+:[\["{I$])[^"]){90,4000})/g])
    for (const m of raw.matchAll(pattern)) {
      const text = m[1].replace(/\\+r/g, "").replace(/\\+n/g, "\n").trim();
      if (PORTAL.test(text) || /[{}<>=;$\[\]]{2,}|":|:T[0-9a-f]+,/.test(text) || text.split(/\s+/).length < 15) continue;
      const score = new Set((text.match(about) || []).map(plain)).size;
      if (score > top || (score === top && text.length > best.length)) [best, top] = [text, score];
    }
  return best;
}
function photosOf(raw, url, meta, ld) {
  const list = [];
  const add = (value, trusted = false) => {
    if (!value || /^data:/.test(value)) return;
    try {
      let u = new URL(value.trim(), url);
      const inner = u.pathname.includes("/_next/image") && u.searchParams.get("url");
      if (inner) u = new URL(inner, url);
      if (!/^https?:$/.test(u.protocol)) return;
      u.protocol = "https:";
      if (!trusted && JUNK.test(u.pathname)) return;
      list.push({ href: u.href, trusted });
    } catch {}
  };
  ld.images.forEach((x) => add(x, true));
  const cover = meta["og:image:secure_url"] || meta["og:image"] || meta["twitter:image"];
  add(cover, true);
  for (const [tag] of raw.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
    for (const name of ["data-src", "data-original", "data-lazy", "src"]) add(attr(tag, name));
    const sets = attr(tag, "srcset") || attr(tag, "data-srcset");
    if (sets) add(sets.split(/,\s+/).at(-1).trim().split(/\s+/)[0]);
  }
  for (const m of raw.matchAll(/https?:\/\/[^\s"'<>\\()]+?\.(?:jpe?g|png|webp)(?:\?[^\s"'<>\\)]*)?/gi)) add(m[0]);

  // Fotos que só aparecem na parte de anúncios parecidos ficam de fora
  const body = raw.search(/<h1\b/i),
    other = body < 0 ? -1 : raw.slice(body).search(RELATED),
    own = other < 0 ? raw : raw.slice(0, body + other);
  let picked = list.filter((p) => p.trusted || other < 0 || own.includes(p.href.split("/").at(-1)));
  // 1) O código do anúncio costuma aparecer no endereço das fotos dele
  const ids = (new URL(url).pathname.match(/\d{4,}/g) || []).sort((a, b) => b.length - a.length);
  const byId = ids.map((id) => list.filter((p) => p.href.includes(id))).find((l) => l.length);
  if (byId) picked = byId;
  else if (!cover && ld.images.length > 1) picked = list.filter((p) => p.trusted);
  else if (cover) {
    // 2) Sem código: mesma pasta da foto de capa
    const folder = (h) => h.split("?")[0].replace(/[^/]+$/, "");
    const base = list.find((p) => p.trusted && folder(p.href));
    const same = base ? list.filter((p) => folder(p.href) === folder(base.href)) : [];
    if (new Set(same.map((p) => p.href)).size > 2) picked = same;
    else if (ld.images.length > 1) picked = list.filter((p) => p.trusted);
  }
  // 3) A página pode trazer só o nome dos arquivos que ainda não carregou
  const known = picked.find((p) => /\/[^/?]*\d{5,}[^/?]*\.(jpe?g|png|webp)$/i.test(p.href));
  if (known) {
    const file = known.href.split("/").at(-1),
      folder = known.href.slice(0, -file.length),
      shape = file
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/[0-9a-f]{12,}/gi, "[0-9a-f]{12,}")
        .replace(/\d+(?![^[]*\])/g, "\\d+");
    if (byId || cover)
      for (const m of raw.matchAll(new RegExp(`(?<=["'/\\s])${shape}(?=["'\\s?])`, "gi"))) {
        const before = raw.slice(Math.max(0, m.index - 80), m.index).match(/[\w./:-]*$/)[0];
        // Se vier com caminho, ele precisa ser o deste anúncio
        if (!before.includes("/") || !ids.length || ids.some((id) => before.includes(id)))
          picked = [...picked, { href: folder + m[0] }];
      }
  }
  // Mesma foto em vários tamanhos: fica a maior até 2000 px
  const size = (h) =>
    Math.max(0, ...(h.match(/(?<![\d])0*(\d{3,4})(?=[x/_.&-]|$)/g) || []).map(Number).filter((n) => n >= 100 && n <= 2000));
  const best = new Map();
  for (const { href } of picked) {
    const path = href.split("?")[0].split("/"),
      name = path.at(-1).replace(/[-_](\d{2,4}x\d{2,4}|small|medium|large|thumb)(?=\.)/i, "");
    const key = name.length < 10 || !/\d{3,}/.test(name) ? path.slice(-2).join("/") + (href.split("?")[1] || "") : name;
    const old = best.get(key);
    if (!old || size(href) > size(old)) best.set(key, href);
  }
  return [...best.values()].slice(0, 40);
}

export function extrairPagina(html, url) {
  const meta = metas(html),
    ld = jsonLd(html);
  const strip = (t) =>
    squeeze(t)
      .replace(/\s+[|•]\s+.*$/, "")
      .replace(/\s+-\s+(ID|C[oó]d|Ref)\b.*$/i, "")
      .trim();
  const h1 = strip((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || "").replace(/<[^>]+>/g, " "));
  const pageTitle = squeeze(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
  const social = squeeze(meta["og:title"]),
    summary = squeeze(meta["og:description"] || meta.description);
  // Do título principal em diante, até os anúncios parecidos
  const start = html.search(/<h1\b/i),
    whole = visible(html);
  let main = start > 0 ? visible(html.slice(start)) : whole;
  const cut = main.slice(60).search(RELATED);
  if (cut >= 0) main = main.slice(0, 60 + cut);
  const text = start > 0 ? main + "\n" + visible(html.slice(0, start)).slice(-600) : main;

  const paragraphs = main
    .split("\n")
    .filter((l) => l.length > 90 && !PORTAL.test(l));
  const raw = unescape(html);
  const title = h1.length > 5 && h1.length <= 140 ? h1 : strip(ld.title || social || pageTitle);
  const ficha = build({
    title,
    head: [pageTitle, social, summary, h1].filter(Boolean).join("\n"),
    url: new URL(url).pathname,
    text,
    description: paragraphs.slice(0, 4).join("\n") || ld.description || hiddenDescription(raw) || summary,
    ld: { ...ld, price: ld.price || meta["product:price:amount"] || meta["og:price:amount"] },
  });
  return { ficha, fotos: photosOf(raw, url, meta, ld) };
}
