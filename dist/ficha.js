// Ficha completa do imóvel: campos, localização no mapa e o que se lê da descrição.
// O que vai para o site e para o robô está em supabase/ficha_imovel.sql e em coti/_shared/detalhes.ts.
import { lerDetalhes } from "./extrair.js";

const SIM = ["", "Sim", "Não"];
const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");
/** [nome, rótulo, tipo ou opções] · grupos na ordem do formulário */
export const GRUPOS = {
  medidas: [
    ["suites", "Suítes", "int"],
    ["lavabos", "Lavabos", "int"],
    ["parking", "Vagas de garagem", "int"],
    ["parkingCovered", "Vagas cobertas", "int"],
    ["landArea", "Área do terreno (m²)", "num"],
    ["front", "Frente do terreno (m)", "num"],
    ["floor", "Andar", "text"],
    ["yearBuilt", "Ano de construção", "int"],
    ["condition", "Estado", ["", "Novo", "Usado", "Reformado", "Precisa de reforma", "Na planta", "Em construção"]],
    ["furnished", "Mobília", ["", "Mobiliado", "Semimobiliado", "Sem móveis"]],
    ["sun", "Posição solar", ["", "Nascente", "Poente", "Norte", "Sul"]],
  ],
  valores: [
    ["condoFee", "Condomínio (R$ por mês)", "num"],
    ["iptu", "IPTU (R$ por ano)", "num"],
    ["financing", "Aceita financiamento", SIM],
    ["mcmv", "Minha Casa Minha Vida", SIM],
    ["fgts", "Aceita FGTS", SIM],
    ["trade", "Aceita permuta", SIM],
    ["pets", "Aceita pets", SIM],
    ["availableFrom", "Disponível a partir de", "date"],
    ["guarantee", "Garantias do aluguel", "text", "Caução, fiador, seguro-fiança", true],
  ],
  documentos: [
    ["docs", "Documentação", ["", "Escritura e matrícula em dia", "Financiado", "Em inventário", "Em regularização", "Só contrato"]],
    ["habitese", "Habite-se", SIM],
    ["occupancy", "Ocupação", ["", "Vazio", "Proprietário mora", "Alugado"]],
  ],
};
/** Só para o corretor: não vai para o site nem para o cliente */
export const PRIVADOS = [
  ["owner", "Proprietário", "text"],
  ["ownerPhone", "Telefone do proprietário", "tel"],
  ["minPrice", "Valor mínimo aceito (R$)", "num"],
  ["commission", "Comissão", "text"],
  ["exclusive", "Exclusividade", SIM],
  ["keys", "Onde estão as chaves", "text"],
  ["registry", "Matrícula", "text"],
  ["notes", "Anotações", "area"],
];
export const CARACTERISTICAS = [
  "Quintal", "Churrasqueira", "Área gourmet", "Piscina", "Edícula", "Varanda", "Lavanderia", "Closet", "Escritório", "Despensa",
  "Cozinha planejada", "Móveis planejados", "Ar-condicionado", "Energia solar", "Aquecedor solar", "Poço artesiano", "Piso em porcelanato", "Jardim",
  "Portão elétrico", "Cerca elétrica", "Câmeras de segurança", "Alarme", "Interfone", "Muro alto", "Condomínio fechado", "Portaria 24 horas",
  "Elevador", "Academia", "Salão de festas", "Playground", "Quadra", "Acessibilidade", "Rua asfaltada", "Esquina",
];

const numero = (v) => {
  const s = String(v ?? "").trim().replace(/[^\d.,-]/g, "");
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const valor = (tipo, v) => (tipo === "int" ? Math.round(numero(v)) : tipo === "num" ? numero(v) : String(v ?? "").trim());
const cheio = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v && !(Array.isArray(v) && !v.length)));

/** Lê os campos do formulário. Só guarda o que foi preenchido. */
export function lerFicha(f) {
  const details = {}, internal = {};
  for (const [k, , tipo] of Object.values(GRUPOS).flat()) details[k] = valor(tipo, f["d_" + k]);
  for (const [k, , tipo] of PRIVADOS) internal[k] = valor(tipo, f["x_" + k]);
  for (const k of ["cep", "complement", "reference", "condoName"]) details[k] = String(f["d_" + k] ?? "").trim();
  details.features = [
    ...CARACTERISTICAS.filter((c) => f["feat:" + c]),
    ...String(f.moreFeatures || "").split(/[,;\n]/).map((x) => x.trim().slice(0, 60)).filter(Boolean),
  ].filter((x, i, l) => l.indexOf(x) === i).slice(0, 60);
  const ponto = lerCoordenadas(`${f.lat}, ${f.lng}`);
  if (ponto) Object.assign(details, ponto, { geo: f.geo || "manual" });
  details.showAddress = !!f.showAddress;
  return { details: cheio(details), internal: cheio(internal) };
}
/** Imóvel ainda sem ficha: aproveita o que a descrição já diz, para o corretor conferir. */
export function sugerir(p) {
  if (Object.keys(p.details || {}).some((k) => !["lat", "lng", "geo", "cep"].includes(k)) || !p.notes) return null;
  const lido = lerDetalhes(`${p.title}\n${p.notes}`);
  return Object.keys(lido).length ? { ...lido, ...(p.details || {}) } : null;
}

/** Linhas preenchidas, para a tela do imóvel. O que é particular vem marcado. */
export function resumo(p) {
  const linha = (dados, extra = "") => ([k, rotulo, tipo]) => {
    const v = dados?.[k];
    if (!v) return null;
    const t = tipo === "date" ? v.split("-").reverse().join("/") : typeof v === "number" ? (k === "yearBuilt" ? String(v) : v.toLocaleString("pt-BR")) : v;
    return [rotulo.replace(/ \((R\$|m²|m).*\)/, "") + extra, /R\$/.test(rotulo) ? `R$ ${t}` : /\(m²\)/.test(rotulo) ? `${t} m²` : /\(m\)/.test(rotulo) ? `${t} m` : t];
  };
  return [
    ["Condomínio ou residencial", p.details?.condoName],
    ["Referência", p.details?.reference],
    ...Object.values(GRUPOS).flat().map(linha(p.details)),
    ["Características", (p.details?.features || []).join(", ")],
    ...PRIVADOS.map(linha(p.internal, " (só você)")),
  ].filter((x) => x?.[1]);
}

// ---------------------------------------------------------------- HTML
export function camposDaFicha({ p, esc, field }) {
  const d = p.details || {}, x = p.internal || {};
  const campo = (prefixo, dados) => ([k, rotulo, tipo, dica = "", largo]) =>
    Array.isArray(tipo)
      ? `<div class="field"><label for="f-${prefixo}${k}">${esc(rotulo)}</label><select id="f-${prefixo}${k}" name="${prefixo}${k}">${tipo.map((o) => `<option value="${esc(o)}" ${o === (dados[k] || "") ? "selected" : ""}>${esc(o || "Não informado")}</option>`).join("")}</select></div>`
      : tipo === "area"
        ? `<div class="field full"><label for="f-${prefixo}${k}">${esc(rotulo)}</label><textarea id="f-${prefixo}${k}" name="${prefixo}${k}" rows="3" maxlength="1500">${esc(dados[k] || "")}</textarea></div>`
        : field(rotulo, prefixo + k, typeof dados[k] === "number" ? String(dados[k]).replace(".", ",") : dados[k] || "", tipo === "date" || tipo === "tel" ? tipo : "text", `${tipo === "int" ? 'inputmode="numeric"' : tipo === "num" ? 'inputmode="decimal"' : ""} maxlength="160" autocomplete="off" placeholder="${esc(dica)}"`, largo);
  const lista = (g) => GRUPOS[g].map(campo("d_", d)).join("");
  const tem = new Set(d.features || []);
  return {
    local:
      `<div class="field"><label for="f-d_cep">CEP</label><input id="f-d_cep" name="d_cep" value="${esc(d.cep || "")}" inputmode="numeric" maxlength="9" autocomplete="off" placeholder="79000-000"></div>` +
      `<div class="field"><label for="f-uf">Estado</label><select id="f-uf" name="uf"><option value="">Escolha</option>${UFS.map((u) => `<option ${u === p.uf ? "selected" : ""}>${u}</option>`).join("")}</select></div>` +
      field("Endereço: rua e número", "address", p.address, "text", "maxlength=160 autocomplete=off placeholder=\"Rua das Flores, 41\"", true) +
      field("Complemento", "d_complement", d.complement || "", "text", 'maxlength="80" autocomplete="off" placeholder="Bloco B, apto 12"') +
      field("Bairro", "neighborhood", p.neighborhood) +
      field("Cidade", "city", p.city) +
      field("Condomínio ou residencial", "d_condoName", d.condoName || "", "text", 'maxlength="80" autocomplete="off"') +
      field("Ponto de referência", "d_reference", d.reference || "", "text", 'maxlength="160" autocomplete="off" placeholder="Perto do novo hospital"', true) +
      `<div class="full geo"><div class="geomap" id="geoMap"></div><p class="sub" id="geoNote" role="status"></p>
      <div class="actions"><button type="button" class="btn" id="geoFind">Localizar pelo endereço</button><button type="button" class="btn" id="geoHere">Estou no imóvel agora</button></div>
      <div class="field"><label for="geoPaste">Corrigir o ponto: cole as coordenadas ou o link do Google Maps</label><input id="geoPaste" autocomplete="off" placeholder="-20.53204, -54.61313"></div>
      <input type="hidden" name="lat" id="f-lat" value="${esc(d.lat || "")}"><input type="hidden" name="lng" id="f-lng" value="${esc(d.lng || "")}"><input type="hidden" name="geo" id="f-geo" value="${esc(d.geo || "")}"></div>
      <label class="check full"><input type="checkbox" name="showAddress" ${d.showAddress ? "checked" : ""}>Mostrar o endereço e o ponto exato no site</label><p class="sub full">Desmarcado, o site mostra só a região. O robô passa o endereço a quem pedir.</p>`,
    medidas: lista("medidas"),
    valores: lista("valores"),
    caracteristicas:
      `<div class="full feats">${CARACTERISTICAS.map((c) => `<label><input type="checkbox" name="feat:${esc(c)}" ${tem.has(c) ? "checked" : ""}><span>${esc(c)}</span></label>`).join("")}</div>` +
      field("Outras, separadas por vírgula", "moreFeatures", (d.features || []).filter((c) => !CARACTERISTICAS.includes(c)).join(", "), "text", 'maxlength="500" autocomplete="off"', true),
    documentos: lista("documentos"),
    privado: PRIVADOS.map(campo("x_", x)).join(""),
  };
}

// ---------------------------------------------------------------- mapa
/** "-20.5, -54.6", link do Google Maps com @lat,lng, !3dlat!4dlng ou q=lat,lng */
export function lerCoordenadas(texto) {
  const t = decodeURIComponent(String(texto ?? "").replace(/%(?![\da-f]{2})/gi, ""));
  const m =
    t.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/) || t.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/) || t.match(/(-?\d{1,2}\.\d{3,})\s*[,;\s]\s*(-?\d{1,3}\.\d{3,})/);
  if (!m) return null;
  const lat = +(+m[1]).toFixed(6), lng = +(+m[2]).toFixed(6);
  return lat > -34 && lat < 6 && lng > -74 && lng < -32 ? { lat, lng } : null; // Brasil
}
const simples = (v) => String(v ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
async function osm(caminho, params) {
  const r = await fetch(`https://nominatim.openstreetmap.org/${caminho}?${new URLSearchParams({ format: "jsonv2", "accept-language": "pt-BR", ...params })}`, {
    referrerPolicy: "strict-origin",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw new Error("O mapa não respondeu. Tente de novo em instantes.");
  return r.json();
}
/** Acha o ponto pelo endereço. Devolve também o quanto ele é exato: numero, rua ou bairro. */
export async function localizar({ address, neighborhood, city, uf }) {
  if (!city) return null;
  const estado = uf ? { state: uf } : {};
  const pega = (l, geo) => l?.[0] && { lat: +(+l[0].lat).toFixed(6), lng: +(+l[0].lon).toFixed(6), geo };
  if (address) {
    const [, rua, num] = address.match(/^(.*?)(?:\s*,\s*|\s+n[ºo°.]?\s*|\s+)(\d{1,5}\b.*)?$/) || [, address];
    const nome = (num ? rua : address).replace(/,.*$/, "").trim();
    const casa = num?.match(/\d+/)?.[0];
    const l = await osm("search", { limit: "5", countrycodes: "br", addressdetails: "1", street: [casa, nome].filter(Boolean).join(" "), city, ...estado });
    // Ruas com o mesmo nome: prefere a do bairro informado
    const b = simples(neighborhood).split(" ").at(-1);
    const certa = (b && l.find((x) => simples(x.display_name).includes(b))) || l[0];
    if (certa) return pega([certa], certa.address?.house_number ? "numero" : "rua");
  }
  if (!neighborhood) return null;
  return pega(await osm("search", { limit: "1", countrycodes: "br", q: [neighborhood, city, uf, "Brasil"].filter(Boolean).join(", ") }), "bairro") || null;
}
export async function buscarCep(cep) {
  const n = String(cep).replace(/\D/g, "");
  if (n.length !== 8) return null;
  const r = await fetch(`https://viacep.com.br/ws/${n}/json/`, { signal: AbortSignal.timeout(10000) }).then((x) => x.json()).catch(() => null);
  return r && !r.erro ? { address: r.logradouro, neighborhood: r.bairro, city: r.localidade, uf: r.uf } : null;
}
export const linkDoMapa = (d) => (d?.lat && d?.lng ? `https://www.google.com/maps?q=${d.lat},${d.lng}` : "");
const PRECISAO = {
  numero: "Ponto encontrado pelo número da casa.",
  rua: "Ponto na rua certa, mas o número pode ficar mais adiante. Confira e corrija abaixo.",
  bairro: "Não achei a rua: o ponto está no bairro. Corrija abaixo.",
  gps: "Ponto marcado pela sua localização.",
  manual: "Ponto corrigido por você.",
};

/** Liga o mapa do formulário: localiza sozinho quando o endereço muda e aceita GPS ou coordenadas coladas. */
export function ligarMapa(box, esc) {
  const el = (id) => box.querySelector("#" + id), v = (n) => box.querySelector(`[name="${n}"]`)?.value.trim() || "";
  const nota = (t) => (el("geoNote").textContent = t);
  const local = () => ({ address: v("address"), neighborhood: v("neighborhood"), city: v("city"), uf: v("uf") });
  let vez = 0;
  const mostrar = () => {
    const l = local(), ponto = lerCoordenadas(`${v("lat")}, ${v("lng")}`);
    const q = ponto ? `${ponto.lat},${ponto.lng}` : [l.address, l.neighborhood, l.city, l.uf].filter(Boolean).join(", ");
    const src = q ? `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=${ponto || l.address ? 17 : 14}&hl=pt-BR&output=embed` : "";
    const atual = el("geoMap").querySelector("iframe");
    if ((atual?.src || "") !== src) el("geoMap").innerHTML = src ? `<iframe title="Mapa do imóvel" loading="lazy" src="${esc(src)}"></iframe>` : "";
  };
  const marcar = (p, texto) => {
    for (const k of ["lat", "lng", "geo"]) el("f-" + k).value = p?.[k] || "";
    nota(texto ?? (PRECISAO[p?.geo] || ""));
    mostrar();
  };
  const achar = async (forcado) => {
    // Ponto marcado à mão ou por GPS só muda se ele pedir
    if (!forcado && ["gps", "manual"].includes(v("geo"))) return mostrar();
    const l = local();
    if (!l.city || (!l.address && !l.neighborhood)) return forcado ? nota("Preencha a rua ou o bairro, e a cidade.") : mostrar();
    const minha = ++vez;
    nota("Localizando...");
    try {
      const p = await localizar(l);
      if (minha !== vez || !box.isConnected) return;
      marcar(p, p ? undefined : "Não achei este endereço no mapa. Corrija abaixo.");
    } catch (e) {
      if (minha === vez) nota(e.name === "TimeoutError" ? "O mapa demorou a responder. Tente de novo." : e.message);
    }
  };
  for (const n of ["address", "neighborhood", "city", "uf"]) box.querySelector(`[name="${n}"]`).addEventListener("change", () => achar(false));
  el("f-d_cep").addEventListener("input", async (e) => {
    const n = e.target.value.replace(/\D/g, "").slice(0, 8);
    e.target.value = n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n;
    if (n.length !== 8) return;
    const c = await buscarCep(n);
    if (!box.isConnected) return;
    if (!c) return nota("CEP não encontrado. Preencha o endereço à mão.");
    for (const [k, val] of Object.entries(c)) {
      const campo = box.querySelector(`[name="${k}"]`);
      if (val && (!campo.value.trim() || k === "uf" || k === "city")) campo.value = val; // não troca rua nem bairro já escritos
    }
    achar(false);
  });
  el("geoFind").onclick = () => achar(true);
  el("geoHere").onclick = () => {
    if (!navigator.geolocation) return nota("Este aparelho não informa a localização.");
    nota("Lendo a sua localização...");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        vez++;
        const p = { lat: +coords.latitude.toFixed(6), lng: +coords.longitude.toFixed(6), geo: "gps" };
        marcar(p, `${PRECISAO.gps} Precisão de ${Math.round(coords.accuracy)} m.`);
        const a = (await osm("reverse", { lat: p.lat, lon: p.lng, zoom: "18", addressdetails: "1" }).catch(() => null))?.address;
        if (!a || !box.isConnected) return;
        const dados = { address: a.road, neighborhood: a.neighbourhood || a.suburb, city: a.city || a.town || a.village, uf: a["ISO3166-2-lvl4"]?.slice(3) };
        for (const [k, val] of Object.entries(dados)) {
          const campo = box.querySelector(`[name="${k}"]`);
          if (val && !campo.value.trim()) campo.value = val;
        }
      },
      (e) => nota(e.code === 1 ? "Permita o acesso à localização nas configurações do navegador e tente de novo." : "Não consegui ler a sua localização. Tente ao ar livre."),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  };
  el("geoPaste").addEventListener("input", (e) => {
    const p = lerCoordenadas(e.target.value);
    if (p) {
      vez++;
      marcar({ ...p, geo: "manual" });
      e.target.value = "";
    } else if (/goo\.gl/i.test(e.target.value)) nota("Esse link curto não traz as coordenadas. No Google Maps, segure o dedo no lugar certo e copie os números que aparecem na busca.");
  });
  if (v("geo")) nota(PRECISAO[v("geo")] || "");
  mostrar();
  if (!v("lat") && v("address")) achar(false);
}
