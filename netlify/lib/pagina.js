// HTML da página pública do imóvel. Funciona sem JavaScript; dist/imovel.js só
// acrescenta setas, miniaturas, tela cheia e o compartilhar do celular.
export const EMPRESA = "380e70d8-bdaa-489f-9d38-3af0bcc00c25";
const CORRETOR = { nome: "Rodrigo Amaral", creci: "CRECI-MS 6256", whatsapp: "5567993131112", instagram: "rodrigoamaral.imoveis" };

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const https = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === "https:" ? u.href : "";
  } catch {
    return "";
  }
};
const numero = (v) => Number(v).toLocaleString("pt-BR");
const dinheiro = (v) =>
  Number(v) > 0 ? Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }) : "";
const sufixo = (m) => (m === "Locação anual" ? "/mês" : m === "Temporada" ? "/diária" : "");
const zap = (texto) => `https://wa.me/${CORRETOR.whatsapp}?text=${encodeURIComponent(texto)}`;

// Lucide · dist/assets/lucide-LICENSE.txt
const TRACOS = {
  quartos: '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/>',
  suites: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  banheiros: '<path d="M10 4 8 6"/><path d="M17 19v2"/><path d="M2 12h20"/><path d="M7 19v2"/><path d="M9 5 7.6 3.7A2.4 2.4 0 0 0 4 5v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  vagas: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  area: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  total: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/>',
  local: '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  ok: '<path d="M20 6 9 17l-5-5"/>',
  zap: '<path d="M20.5 11.8a8.4 8.4 0 0 1-12.4 7.4L3 21l1.6-5.1a8.4 8.4 0 1 1 15.9-4.1Z"/><path d="M8 8c0 4 3 7 7 7l1-2-3-1-1 1-2-2 1-1-1-3z"/>',
  visita: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
  enviar: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
};
const icone = (n) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRACOS[n]}</svg>`;

const MARCADOR = /^\s*(?:[✅✔☑•▪●◦🔹👉📐📏]\uFE0F?|[-–*](?=\s))\s*/u;
const PRECO = /^[^\p{L}\d]*(valor|preço|aluguel)(\s+(de venda|do imóvel|à vista|total))?\s*:?\s*R\$\s*[\d.,]+(\s*mil)?(\s*\/?\s*(mês|mensais))?[^\p{L}\d]*$/iu;
const DESCARTE = [
  /^\W*(destaques|características|diferenciais)\b.{0,25}$/iu, // vira o título da lista
  /^\W*(rodrigo amaral|corretor(a)? de im[óo]veis|creci)\b.{0,60}$/iu, // assinatura: já há o cartão do corretor
  /^.{0,110}\b(entre em contato|agende (já )?(a )?sua visita|chame no whatsapp|fale comigo)\b.{0,60}$/iu, // já há botões
  /\(?\b\d{2}\)?\s?9?\s?\d{4}[-\s.]?\d{4}\b/, // telefone
];
const SELO = /^((semi)?mobiliad[oa]|aceita (financiamento|permuta))$/i;
const MEDIDA = /^\d+ (suítes?|vagas?)$|^(área total|terreno) [\d.,]+ m²$/i;
const medida = (v) => Number(String(v).replace(/\.(?=\d{3})/g, "").replace(",", ".")) || 0;

/**
 * Organiza o texto do anúncio. Só reaproveita o que está escrito: nada é deduzido.
 * Sai o que é repetido na página (preço, assinatura, telefone) e o link de origem.
 */
export function lerDescricao(texto, temPreco) {
  const limpo = String(texto ?? "")
    .replace(/(https?:\/\/|www\.)\S+/gi, "")
    .replace(/\*([^*\n]+)\*/g, "$1");
  const r = { destaques: [], selos: [], texto: [], local: [] };
  const linhas = limpo.split("\n").map((l) => l.trim());
  linhas.forEach((l, n) => {
    if (!l || (temPreco && PRECO.test(l)) || DESCARTE.some((d) => d.test(l))) return;
    if (n < 2 && l === l.toUpperCase() && /VENDA|VENDE|ALUG|LOCA/.test(l)) return; // "CASA À VENDA NO..."
    // Resumo acrescentado na importação: "1 suíte · 2 vagas · Terreno 198 m² · Mobiliado"
    const partes = l.split(" · ").map((p) => p.trim());
    if (partes.every((p) => SELO.test(p) || (partes.length > 1 && p.length < 34 && !/R\$/.test(p)))) {
      for (const p of partes)
        if (SELO.test(p)) r.selos.push(p);
        else if (!MEDIDA.test(p)) r.destaques.push(p);
      return;
    }
    if (l.startsWith("📍")) r.local.push(l.replace(/^📍\s*/u, ""));
    else if (MARCADOR.test(l)) {
      const item = l.replace(MARCADOR, "").trim();
      if (item) r.destaques.push(item[0].toUpperCase() + item.slice(1));
    } else r.texto.push(l);
  });
  const acha = (re) => limpo.match(re)?.[1];
  r.suites = Number(acha(/(\d+)\s*su[ií]tes?\b/i)) || 0;
  r.vagas = Number(acha(/(\d+)\s*(?:vagas?|carros?)\b/i)) || 0;
  r.areaTotal = medida(acha(/(?:área total|terreno)\s*(?:de|com|:)?\s*([\d.,]*\d)\s*m/i) ?? 0);
  if (/minha casa,? minha vida/i.test(limpo)) r.selos.push("Minha Casa Minha Vida");
  if (/aceita financiamento/i.test(limpo) && !/não aceita financiamento/i.test(limpo)) r.selos.push("Aceita financiamento");
  r.selos = [...new Set(r.selos)];
  return r;
}

const CSS = `@font-face{font-family:Inter;src:url(/assets/inter.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{--marinho:#061424;--tinta:#122138;--aco:#56657a;--linha:#d5dce5;--lima:#c1e654;--mata:#1f5f2d;--papel:#f4f6fa}
*{box-sizing:border-box;margin:0}
html{scroll-behavior:smooth}
body{font:16px/1.55 Inter,system-ui,sans-serif;color:var(--tinta);background:#fff;letter-spacing:-.01em;padding-bottom:calc(84px + env(safe-area-inset-bottom))}
a{color:inherit}ul{list-style:none;padding:0}
svg{width:22px;height:22px;flex:none}
a:focus-visible,button:focus-visible,.fotos:focus-visible{outline:3px solid #4f9c38;outline-offset:2px}
.faixa{max-width:1180px;margin:auto;padding-inline:20px}
.topo{background:var(--marinho);color:#fff}
.topo .faixa{display:flex;align-items:center;gap:12px;padding-block:10px}
.topo img{width:44px;height:44px;border-radius:50%}
.topo b{display:block;font-size:17px;line-height:1.2}.topo small{color:#b9c4d2;font-size:13px}
.palco{background:var(--marinho)}.palco .faixa{padding-inline:0}.moldura{position:relative;min-width:0}
.fotos{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.fotos::-webkit-scrollbar{display:none}
.fotos a{flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;cursor:zoom-in}
.fotos img{display:block;width:100%;height:min(78vw,540px);object-fit:cover}
.fotos img.alta{object-fit:contain}
.conta{position:absolute;right:14px;bottom:14px;background:#061424d9;color:#fff;font-size:14px;font-weight:560;padding:4px 12px;border-radius:99px;font-variant-numeric:tabular-nums;pointer-events:none}
.seta{position:absolute;top:50%;translate:0 -50%;width:48px;height:48px;border-radius:50%;border:0;background:#fff;color:var(--tinta);cursor:pointer;place-items:center;display:none}
.seta[disabled]{opacity:.35;cursor:default}
.seta.ant{left:16px}.seta.prox{right:16px}.seta.ant svg{rotate:180deg}
.minis{display:none}
.cabeca{padding-block:22px 20px}
.tipo{color:var(--aco);font-size:15px}
h1{font-size:clamp(25px,6.6vw,38px);line-height:1.16;letter-spacing:-.04em;font-weight:720;margin:4px 0 10px;text-wrap:balance}
.onde{display:flex;gap:7px;align-items:flex-start;color:#3d4c61}.onde svg{width:19px;height:19px;margin-top:3px}
.valor{font-size:33px;line-height:1.1;font-weight:740;letter-spacing:-.045em;color:var(--mata)}
.valor small{font-size:17px;font-weight:560;letter-spacing:-.01em}
.linha{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:20px}
.enviar{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 15px;border:1px solid var(--linha);border-radius:8px;background:#fff;font:inherit;font-weight:600;color:inherit;text-decoration:none;cursor:pointer}
.enviar svg{width:19px;height:19px}
/* Quadro de medidas, como o carimbo de uma planta: uma folha só, dividida por fios */
.quadro{display:grid;grid-template-columns:repeat(3,1fr);border:1.5px solid var(--tinta);border-radius:3px;overflow:hidden;background:var(--linha);gap:1px}
.quadro li{background:#fff;padding:14px 12px 12px;display:flex;flex-direction:column}
.quadro svg{color:var(--mata);margin-bottom:9px}
.quadro b{font-size:21px;line-height:1.15;font-weight:700;letter-spacing:-.035em;white-space:nowrap}
.quadro span{font-size:14px;color:var(--aco);line-height:1.3}
.quadro.duas{grid-template-columns:repeat(2,1fr)}
.quadro .larga{grid-column:span 2}
.selos{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.selos li{background:#eaf5d0;color:#24461b;font-weight:600;font-size:15px;padding:6px 12px;border-radius:6px}
section{padding-top:34px}
h2{font-size:22px;line-height:1.25;letter-spacing:-.035em;font-weight:700;margin-bottom:14px}
.oferece{display:grid;gap:0 28px}
.oferece li{display:flex;gap:11px;padding:9px 0;border-bottom:1px solid #e8ecf1}
.oferece svg{width:19px;height:19px;color:var(--mata);margin-top:3px;stroke-width:2.4}
.prosa p{max-width:68ch;overflow-wrap:anywhere}.prosa p+p{margin-top:12px}
.mapa{border:0;width:100%;height:280px;display:block;background:var(--papel);border-radius:3px}
.nota{color:var(--aco);font-size:15px;margin-top:10px}
.lado{padding-top:34px}
.lado .valor,.lado .tipo{display:none}
.botao{display:flex;align-items:center;justify-content:center;gap:9px;min-height:52px;padding:0 16px;border-radius:8px;border:1px solid var(--linha);background:#fff;text-decoration:none;font-weight:650;text-align:center}
.botao.cheio{background:var(--lima);border-color:var(--lima)}
.acoes{display:grid;gap:10px}
.corretor{display:flex;gap:14px;align-items:center;margin-bottom:16px}
.corretor img{width:64px;height:64px;border-radius:50%}
.corretor b{display:block;font-size:18px;letter-spacing:-.02em}.corretor span{color:var(--aco);font-size:15px}
.outros{background:var(--papel);margin-top:44px;padding-block:32px 36px}
.trilho{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x proximity;margin-inline:-20px;padding:2px 20px 10px;scroll-padding:20px}
.trilho a{flex:0 0 250px;scroll-snap-align:start;background:#fff;text-decoration:none;border-radius:3px;overflow:hidden}
.trilho img{display:block;width:100%;height:160px;object-fit:cover}
.trilho div{padding:13px 14px 16px}.trilho b{font-size:19px;letter-spacing:-.03em;color:var(--mata)}
.trilho p{line-height:1.35;margin:3px 0 6px;font-weight:560}.trilho span{color:var(--aco);font-size:14px}
footer{color:var(--aco);font-size:14px;padding-block:24px}
.barra{position:fixed;inset:auto 0 0;z-index:2;background:#fff;border-top:1px solid var(--linha);padding:10px 16px calc(10px + env(safe-area-inset-bottom));display:grid;grid-template-columns:1.25fr 1fr;gap:10px}
.vazio{padding-block:56px;text-align:center}.vazio p{max-width:42ch;margin:auto;color:var(--aco)}
dialog{border:0;padding:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#03090f;color:#fff}
dialog .fotos{height:100%}dialog .fotos div{flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;display:grid;place-items:center;height:100%}
dialog .fotos img{width:100%;height:100%;object-fit:contain}
.fechar{position:absolute;z-index:1;top:calc(12px + env(safe-area-inset-top));right:14px;min-height:44px;padding:0 18px;border:0;border-radius:99px;background:#fff;color:var(--tinta);font:inherit;font-weight:650;cursor:pointer}
@media(hover:hover){.botao:hover,.enviar:hover{border-color:var(--tinta)}.trilho a:hover p{text-decoration:underline}}
@media(min-width:600px){.quadro:not(.duas){grid-template-columns:repeat(auto-fit,minmax(112px,1fr))}.quadro .larga{grid-column:auto}.oferece{grid-template-columns:1fr 1fr}.mapa{height:340px}}
@media(min-width:960px){body{padding-bottom:0}.barra{display:none}
.palco .faixa{display:grid;grid-template-columns:minmax(0,1fr) 214px;gap:10px;padding:0 20px 20px}
.palco .faixa.sem{grid-template-columns:1fr}
.fotos img{height:540px}.com-js .seta{display:grid}
.com-js .minis{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:102px;gap:7px;height:540px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#4b5b70 transparent}
.minis button{padding:0;border:0;background:none;cursor:pointer;opacity:.62;border-radius:2px;overflow:hidden}
.minis button[aria-current=true]{opacity:1;outline:3px solid var(--lima);outline-offset:-3px}.minis button:hover{opacity:1}
.minis img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}
html:not(.com-js) .palco .faixa{grid-template-columns:1fr}
.corpo{display:grid;grid-template-columns:minmax(0,1fr) 344px;gap:56px;align-items:start}
.cabeca{padding-block:34px 24px}.cabeca .valor{display:none}.linha{margin-top:14px}
.lado{position:sticky;top:24px;margin-top:34px;padding:24px;border:1.5px solid var(--tinta);border-radius:3px;background:#fff}
.lado .valor,.lado .tipo{display:block}.lado .valor{margin:2px 0 20px}
.corretor{border-top:1px solid var(--linha);padding-top:20px;margin:20px 0 0}.lado .contato{display:flex;flex-direction:column}.lado .acoes{order:-1}
.trilho{margin-inline:0;padding-inline:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}.trilho a{max-width:400px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`;

function moldura({ titulo, meta = "", corpo, barra }) {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="theme-color" content="#061424">
${meta}<link rel="icon" type="image/png" href="/favicon.png?v=2" sizes="96x96"><link rel="apple-touch-icon" href="/assets/apple-180.png">
<link rel="preload" href="/assets/inter.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style><script src="/imovel.js" defer></script></head><body>
<header class="topo"><div class="faixa"><img src="/logo-rodrigo-amaral.webp" alt="" width="44" height="44"><div><b>${CORRETOR.nome}</b><small>Corretor de imóveis, ${CORRETOR.creci}</small></div></div></header>
<main>${corpo}</main>
<nav class="barra" aria-label="Falar com o corretor">${barra}</nav>
</body></html>`;
}

export function paginaDoImovel(i, origem) {
  const venda = !["Locação anual", "Temporada"].includes(i.modalidade);
  const valor = dinheiro(i.valor);
  const preco = `<p class="valor">${valor ? `${esc(valor)}${sufixo(i.modalidade) ? `<small>${sufixo(i.modalidade)}</small>` : ""}` : "Valor sob consulta"}</p>`;
  const bairro = [i.bairro, i.cidade].filter(Boolean).join(", ");
  const local = [bairro, i.uf].filter(Boolean).join(" - ");
  const d = lerDescricao(i.descricao, !!valor);
  const fotos = [...new Set([i.capa, ...(Array.isArray(i.fotos) ? i.fotos : [])].map(https))].filter(Boolean);
  const link = `${origem}/imovel/${encodeURIComponent(i.codigo)}`;
  const area = Number(i.area) || 0;
  const terreno = /terreno|rural/i.test(i.tipo || "");
  const medidas = [
    ["quartos", i.quartos, "quarto", "quartos"],
    ["suites", d.suites, "suíte", "suítes"],
    ["banheiros", i.banheiros, "banheiro", "banheiros"],
    ["vagas", d.vagas, "vaga", "vagas"],
  ]
    .filter(([, n]) => Number(n) > 0)
    .map(([k, n, um, muitos]) => [k, String(Number(n)), Number(n) === 1 ? um : muitos]);
  if (area) medidas.push([terreno ? "total" : "area", `${numero(area)} m²`, terreno ? "de área" : "construídos"]);
  if (d.areaTotal && d.areaTotal !== area) medidas.push(["total", `${numero(d.areaTotal)} m²`, "de área total"]);
  const duas = medidas.length < 3 || medidas.length === 4;
  const sobra = duas ? medidas.length % 2 : medidas.length % 3; // a última célula fecha a linha

  const tipo = [i.tipo || "Imóvel", venda ? "à venda" : i.modalidade === "Temporada" ? "para temporada" : "para alugar"].join(" ") + `, cód. ${i.codigo}`;
  const resumo = [
    valor ? valor + sufixo(i.modalidade) : "Valor sob consulta",
    ...medidas.filter(([k]) => k !== "suites" && k !== "total").map(([, n, t]) => (n.includes("m²") ? n : `${n} ${t}`)),
    bairro,
  ]
    .filter(Boolean)
    .join(" · ");
  const meta = [
    ["description", resumo, "name"],
    ["og:type", "website"],
    ["og:locale", "pt_BR"],
    ["og:site_name", "Rodrigo Amaral, corretor de imóveis"],
    ["og:title", i.titulo],
    ["og:description", resumo],
    ["og:url", link],
    ["og:image", fotos[0] || `${origem}/assets/compartilhar.jpg`],
    ["og:image:alt", i.titulo],
    ["twitter:card", "summary_large_image", "name"],
  ]
    .map(([k, v, attr = "property"]) => `<meta ${attr}="${k}" content="${esc(v)}">\n`)
    .join("");

  const ref = `imóvel cód. ${i.codigo}`;
  const falar = zap(`Olá, Rodrigo! Quero saber mais sobre o ${ref}: ${link}`);
  const visitar = zap(`Olá, Rodrigo! Quero marcar uma visita ao ${ref}: ${link}`);
  const simular = zap(`Olá, Rodrigo! Quero uma simulação de financiamento do ${ref}: ${link}`);
  const bt = (href, ic, texto, cheio) => `<a class="botao${cheio ? " cheio" : ""}" href="${esc(href)}" rel="noopener">${ic ? icone(ic) : ""}${texto}</a>`;
  const maps = encodeURIComponent([bairro, i.uf || (/^campo grande$/i.test(i.cidade || "") ? "MS" : ""), "Brasil"].filter(Boolean).join(", "));
  const outros = (Array.isArray(i.outros) ? i.outros : []).filter((o) => https(o.capa));

  return moldura({
    titulo: `${i.titulo} | Rodrigo Amaral`,
    meta,
    barra: bt(falar, "zap", "WhatsApp", true) + bt(visitar, "", "Marcar visita"),
    corpo: `${
      fotos.length
        ? `<div class="palco"><div class="faixa${fotos.length > 1 ? "" : " sem"}"><div class="moldura"><div class="fotos" id="fotos" tabindex="0" role="region" aria-label="Fotos do imóvel">${fotos
            .map((f, n) => `<a href="${esc(f)}"><img src="${esc(f)}" alt="Foto ${n + 1} de ${fotos.length}"${n ? ' loading="lazy"' : ' fetchpriority="high"'}></a>`)
            .join("")}</div>${fotos.length > 1 ? `<p class="conta"><span id="atual">1</span>/${fotos.length}</p>` : ""}</div></div></div>`
        : ""
    }
<div class="faixa corpo"><div>
<div class="cabeca"><p class="tipo">${esc(tipo)}</p><h1>${esc(i.titulo)}</h1>${local ? `<p class="onde">${icone("local")}${esc(local)}</p>` : ""}
<div class="linha">${preco}<a class="enviar" id="enviar" href="https://wa.me/?text=${esc(encodeURIComponent(`${i.titulo}\n${link}`))}" rel="noopener" data-link="${esc(link)}" data-titulo="${esc(i.titulo)}">${icone("enviar")}<span>Compartilhar</span></a></div></div>
${medidas.length ? `<ul class="quadro${duas ? " duas" : ""}">${medidas.map(([k, n, t], x) => `<li${sobra === (duas ? 1 : 2) && x === medidas.length - 1 ? ' class="larga"' : ""}>${icone(k)}<b>${esc(n)}</b><span>${esc(t)}</span></li>`).join("")}</ul>` : ""}
${d.selos.length ? `<ul class="selos">${d.selos.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
${d.destaques.length ? `<section><h2>O que este imóvel oferece</h2><ul class="oferece">${d.destaques.map((s) => `<li>${icone("ok")}<span>${esc(s)}</span></li>`).join("")}</ul></section>` : ""}
${d.texto.length ? `<section class="prosa"><h2>Sobre o imóvel</h2>${d.texto.map((t) => `<p>${esc(t)}</p>`).join("")}</section>` : ""}
${bairro ? `<section><h2>Região</h2><iframe class="mapa" title="Mapa da região: ${esc(bairro)}" loading="lazy" src="https://www.google.com/maps?q=${maps}&amp;z=14&amp;hl=pt-BR&amp;output=embed"></iframe><p class="nota">${d.local.length ? esc(d.local.join(". ")) + ". " : ""}O mapa mostra a região aproximada. O endereço é combinado ao marcar a visita.</p></section>` : ""}
</div>
<aside class="lado" aria-label="Contato"><p class="tipo">${esc(tipo)}</p>${preco}<div class="contato">
<div class="corretor"><img src="/logo-rodrigo-amaral.webp" alt="" width="64" height="64" loading="lazy"><div><b>${CORRETOR.nome}</b><span>Corretor de imóveis<br>${CORRETOR.creci}</span></div></div>
<div class="acoes">${bt(falar, "zap", "Chamar no WhatsApp", true)}${bt(visitar, "visita", "Marcar visita")}${venda ? bt(simular, "", "Pedir simulação de financiamento") : ""}${bt(`https://ig.me/m/${CORRETOR.instagram}`, "", "Chamar no Instagram")}</div></div></aside></div>
${
  outros.length
    ? `<div class="outros"><div class="faixa"><h2>Outros imóveis com o Rodrigo</h2><div class="trilho">${outros
        .map(
          (o) =>
            `<a href="/imovel/${esc(encodeURIComponent(o.codigo))}"><img src="${esc(https(o.capa))}" alt="" loading="lazy"><div><b>${esc(dinheiro(o.valor) ? dinheiro(o.valor) + sufixo(o.modalidade) : "Sob consulta")}</b><p>${esc(o.titulo)}</p><span>${esc([o.bairro, o.cidade].filter(Boolean).join(", "))}</span></div></a>`,
        )
        .join("")}</div></div></div>`
    : ""
}
<footer class="faixa">Preço e disponibilidade podem mudar. Confirme com o Rodrigo.</footer>`,
  });
}

export function semImovel(codigo = "", falha = false) {
  const falar = zap(`Olá, Rodrigo! Procuro um imóvel${codigo ? ` e abri o link do cód. ${codigo}` : ""}.`);
  return moldura({
    titulo: "Imóvel | Rodrigo Amaral",
    barra: `<a class="botao cheio" href="${esc(falar)}" rel="noopener">${icone("zap")}WhatsApp</a><a class="botao" href="https://ig.me/m/${CORRETOR.instagram}" rel="noopener">Instagram</a>`,
    corpo: falha
      ? `<div class="faixa vazio"><h1>Não consegui abrir o imóvel agora</h1><p>Atualize a página em instantes ou chame o Rodrigo, que ele manda as fotos.</p></div>`
      : `<div class="faixa vazio"><h1>Este imóvel não está mais disponível</h1><p>Chame o Rodrigo: ele mostra opções parecidas com o que você procura.</p></div>`,
  });
}
