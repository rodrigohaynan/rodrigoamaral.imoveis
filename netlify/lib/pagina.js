// HTML da parte pública: catálogo e página do imóvel. Funciona sem JavaScript;
// dist/imovel.js acrescenta a galeria e dist/catalogo.js, a busca.
export const EMPRESA = "380e70d8-bdaa-489f-9d38-3af0bcc00c25";
const CORRETOR = { nome: "Rodrigo Amaral", creci: "CRECI-MS 6256", whatsapp: "5567981037629", instagram: "rodrigoamaral.imoveis" };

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
  lupa: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  ajustes: '<path d="M4 6h10"/><path d="M18 6h2"/><circle cx="16" cy="6" r="2"/><path d="M4 12h4"/><path d="M12 12h8"/><circle cx="10" cy="12" r="2"/><path d="M4 18h10"/><path d="M18 18h2"/><circle cx="16" cy="18" r="2"/>',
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

/** O que o corretor preencheu na ficha vale mais que o lido na descrição. */
function aplicarFicha(d, f) {
  if (Number(f.suites)) d.suites = Number(f.suites);
  if (Number(f.parking)) d.vagas = Number(f.parking);
  if (Number(f.landArea)) d.areaTotal = Number(f.landArea);
  for (const [k, selo] of [["financing", "Aceita financiamento"], ["mcmv", "Minha Casa Minha Vida"], ["fgts", "Aceita FGTS"], ["trade", "Aceita permuta"], ["pets", "Aceita pets"]]) {
    if (f[k]) d.selos = d.selos.filter((s) => s !== selo);
    if (f[k] === "Sim") d.selos.push(selo);
  }
  if (/mobiliado$/i.test(f.furnished || "")) d.selos = [...d.selos.filter((s) => !/mobiliad/i.test(s)), f.furnished];
  const dito = semAcento(d.destaques.join(" | "));
  for (const c of Array.isArray(f.features) ? f.features : []) if (!dito.includes(semAcento(c))) d.destaques.push(String(c));
}
function quadroDeDetalhes(f) {
  const n = (v, antes = "", depois = "") => (Number(v) > 0 ? antes + numero(v) + depois : "");
  const data = /^\d{4}-\d{2}-\d{2}$/.test(f.availableFrom || "") ? f.availableFrom.split("-").reverse().join("/") : "";
  return [
    ["Residencial", f.condoName],
    ["Condomínio", n(f.condoFee, "R$ ", " por mês")],
    ["IPTU", n(f.iptu, "R$ ", " por ano")],
    ["Andar", f.floor],
    ["Lavabos", n(f.lavabos)],
    ["Vagas cobertas", n(f.parkingCovered)],
    ["Frente do terreno", n(f.front, "", " m")],
    ["Estado", f.condition],
    ["Ano de construção", Number(f.yearBuilt) > 1800 ? String(f.yearBuilt) : ""],
    ["Posição solar", f.sun],
    ["Garantias", f.guarantee],
    ["Disponível a partir de", data],
  ].filter(([, v]) => v);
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
.topo img{width:52px;height:40px;object-fit:contain}.topo b span{color:var(--lima)}
.topo a{text-decoration:none}.marca{display:flex;align-items:center;gap:12px}.todos{margin-left:auto;font-size:15px;font-weight:600;padding:11px 0;text-align:right;line-height:1.25}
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
.ficha{display:grid;gap:0 28px}.ficha div{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid #e8ecf1}.ficha dt{color:var(--aco)}.ficha dd{font-weight:600;text-align:right}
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
footer{color:var(--aco);font-size:14px;padding-block:24px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 24px}
footer a{text-decoration:none;padding:8px 0;margin:-8px 0}footer a:hover{text-decoration:underline}
.abre{background:var(--marinho);color:#fff;padding-block:20px 4px}
.abre h1{font-size:clamp(25px,7vw,44px);max-width:20ch;margin:0}
.busca{display:none}.com-busca .busca{display:flex}
.modos{gap:4px;border:1px solid #2a3d55;background:#0c1e33;border-radius:12px;padding:4px;margin:18px 0 0;max-width:520px}
.modos label{position:relative;flex:1;cursor:pointer}.modos input{position:absolute;inset:0;opacity:0;cursor:pointer;margin:0}
.modos span{display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;border-radius:9px;font-weight:620;color:#c9d3df}
.modos small{font-size:13px;font-weight:600;color:#7f8fa4;font-variant-numeric:tabular-nums}
.modos input:checked+span{background:var(--lima);color:var(--tinta)}.modos input:checked+span small{color:#3d5418}
.modos input:focus-visible+span{outline:3px solid #fff;outline-offset:2px}
/* Busca presa no topo enquanto a lista rola */
.filtros{position:sticky;top:0;z-index:3;background:var(--marinho);border-bottom:1px solid #1b2e45;padding-block:12px}
.filtros .faixa{display:flex;gap:8px;width:100%}
.campo{flex:1;min-width:0;display:flex;align-items:center;gap:8px;background:#fff;border-radius:10px;padding-left:13px;color:#66758a}
.campo input{flex:1;min-width:0;min-height:48px;border:0;background:none;font:inherit;color:var(--tinta);padding-right:12px;outline:0}
.campo input::placeholder{color:#66758a;opacity:1}
.campo:focus-within{outline:3px solid var(--lima);outline-offset:2px}
.mais{position:relative;flex:none}
.mais summary{list-style:none;display:flex;align-items:center;gap:7px;min-height:48px;padding:0 14px;border:1px solid #3a4d66;border-radius:10px;color:#fff;font-weight:620;cursor:pointer;user-select:none}
.mais summary::-webkit-details-marker{display:none}
.mais[open] summary,.mais summary:has(b:not([hidden])){border-color:var(--lima)}
.mais summary b[hidden]{display:none}.mais summary b{display:grid;place-items:center;min-width:20px;height:20px;border-radius:99px;background:var(--lima);color:var(--tinta);font-size:12px}
.mais summary:focus-visible{outline:3px solid var(--lima);outline-offset:2px}
.painel{position:absolute;right:0;top:calc(100% + 8px);width:min(340px,calc(100vw - 40px));display:grid;gap:16px;padding:16px;background:var(--marinho);border:1px solid #3a4d66;border-radius:12px;box-shadow:0 14px 30px #0006;color:#c9d3df}
.chips{border:0;padding:0;margin:0;display:flex;gap:6px;flex-wrap:wrap}
.chips legend{font-size:14px;padding:0;margin-bottom:6px}
.chips label{position:relative;cursor:pointer}.chips input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer}
.chips span{display:grid;place-items:center;min-width:52px;min-height:40px;padding:0 12px;border:1px solid #3a4d66;border-radius:99px;font-weight:600;color:#fff}
.chips input:checked+span{background:#fff;border-color:#fff;color:var(--tinta)}
.chips input:focus-visible+span{outline:3px solid var(--lima);outline-offset:2px}
.ordem{display:grid;gap:6px;font-size:14px}
.ordem select{min-height:40px;border:0;border-radius:99px;padding:0 14px;font:inherit;font-size:15px;color:var(--tinta);background:#fff}
.contagem{color:var(--aco);padding-block:18px 12px;font-size:15px}
.grade{display:grid;gap:18px 22px}
.grade a{display:flex;flex-direction:column;height:100%;text-decoration:none;border:1.5px solid var(--tinta);border-radius:3px;overflow:hidden;background:#fff}
.foto{position:relative}
.grade img,.grade .semfoto{display:block;width:100%;aspect-ratio:3/2;object-fit:cover;background:var(--papel)}
.semfoto{place-content:center;text-align:center;color:var(--aco)}.grade .semfoto{display:grid}
.selo{position:absolute;left:10px;top:10px;background:var(--marinho);color:#fff;font-size:13px;font-weight:620;padding:5px 10px;border-radius:6px;letter-spacing:0}
.grade .info{padding:14px 16px 14px;flex:1}
.grade .valor{font-size:27px}.grade h2{font-size:17px;line-height:1.3;letter-spacing:-.02em;font-weight:600;margin:6px 0 5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.grade .lugar{display:flex;gap:5px;align-items:flex-start;color:var(--aco);font-size:15px;line-height:1.35}
.grade .lugar svg{width:16px;height:16px;margin-top:2px}
.fatos{display:flex;border-top:1px solid var(--linha)}.grade a{container-type:inline-size}
@container (max-width:400px){.fatos li{flex-direction:column;gap:3px;padding:9px 4px}}
.fatos li{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:11px 4px;font-size:14px;color:var(--aco);white-space:nowrap}.fatos li+li{border-left:1px solid var(--linha)}
.fatos svg{width:17px;height:17px;color:var(--mata)}.fatos b{color:var(--tinta);font-size:15px}
.nada{padding:26px 0 8px;max-width:52ch}.nada[hidden]{display:none}
.pedir{background:var(--papel);margin-top:48px;padding-block:34px 38px}.pedir .faixa{display:grid;gap:34px}
.pedir h2{margin-bottom:6px}.pedir p{color:#3d4c61;margin-bottom:16px;max-width:46ch}.pedir .botao{max-width:360px}
.barra{position:fixed;inset:auto 0 0;z-index:2;background:#fff;border-top:1px solid var(--linha);padding:10px 16px calc(10px + env(safe-area-inset-bottom));display:grid;grid-template-columns:1.25fr 1fr;gap:10px}
.vazio{padding-block:56px;text-align:center}.vazio p{max-width:42ch;margin:auto;color:var(--aco)}
dialog{border:0;padding:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#03090f;color:#fff}
dialog .fotos{height:100%}dialog .fotos div{flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;display:grid;place-items:center;height:100%}
dialog .fotos img{width:100%;height:100%;object-fit:contain}
.fechar{position:absolute;z-index:1;top:calc(12px + env(safe-area-inset-top));right:14px;min-height:44px;padding:0 18px;border:0;border-radius:99px;background:#fff;color:var(--tinta);font:inherit;font-weight:650;cursor:pointer}
@media(hover:hover){.grade a:hover h2{text-decoration:underline}.botao:hover,.enviar:hover{border-color:var(--tinta)}.trilho a:hover p{text-decoration:underline}}
@media(min-width:600px){.grade{grid-template-columns:repeat(2,minmax(0,1fr))}.pedir .faixa{grid-template-columns:1fr 1fr}.quadro:not(.duas){grid-template-columns:repeat(auto-fit,minmax(112px,1fr))}.quadro .larga{grid-column:auto}.oferece,.ficha{grid-template-columns:1fr 1fr}.mapa{height:340px}}
@media(min-width:960px){.grade{grid-template-columns:repeat(3,minmax(0,1fr))}.abre{padding-block:36px 8px}body{padding-bottom:0}.barra{display:none}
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

const RODAPE = (nota) =>
  `<footer class="faixa"><span>${nota}</span><a href="/privacidade">Privacidade</a><a href="/painel" rel="nofollow">Área do corretor</a></footer>`;
const metas = (lista) =>
  lista.map(([k, v, attr = "property"]) => `<meta ${attr}="${k}" content="${esc(v)}">\n`).join("");

// catalogo: true quando a página inicial já é o catálogo (senão a marca não leva a lugar nenhum)
function moldura({ titulo, meta = "", corpo, barra, script = "imovel", catalogo = false, inicio = false }) {
  const marca = `<img src="/assets/simbolo.webp" alt="" width="52" height="40"><div><b>Rodrigo <span>Amaral</span></b><small>Corretor de imóveis, ${CORRETOR.creci}</small></div>`;
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="theme-color" content="#061424">
${meta}<link rel="icon" type="image/png" href="/favicon.png?v=2" sizes="96x96"><link rel="apple-touch-icon" href="/assets/apple-180.png">
<link rel="preload" href="/assets/inter.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style><script src="/${script}.js" defer></script></head><body>
<header class="topo"><div class="faixa">${catalogo && !inicio ? `<a class="marca" href="/">${marca}</a><a class="todos" href="/">Ver todos</a>` : `<div class="marca">${marca}</div>`}</div></header>
<main>${corpo}</main>
<nav class="barra" aria-label="Falar com o corretor">${barra}</nav>
</body></html>`;
}

const lugar = (o) => [o.bairro, o.cidade].filter(Boolean).join(", ");
const modo = (o) => (o.modalidade === "Temporada" ? "temporada" : o.modalidade === "Locação anual" ? "alugar" : "comprar");
const semAcento = (t) => String(t ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const FAIXA = { comprar: "À venda", alugar: "Aluguel", temporada: "Temporada" };
function cartao(o, n) {
  const capa = https(o.capa),
    preco = dinheiro(o.valor);
  const fatos = [
    ["quartos", o.quartos, "quarto", "quartos"],
    ["banheiros", o.banheiros, "banheiro", "banheiros"],
  ]
    .filter(([, x]) => Number(x) > 0)
    .map(([i, x, um, muitos]) => `<li>${icone(i)}<span><b>${Number(x)}</b> ${Number(x) === 1 ? um : muitos}</span></li>`);
  if (Number(o.area) > 0) fatos.push(`<li>${icone("area")}<span><b>${numero(o.area)}</b> m²</span></li>`);
  const busca = semAcento([o.titulo, o.tipo, o.bairro, o.cidade, "cod " + o.codigo].join(" "));
  return `<li data-modo="${modo(o)}" data-quartos="${Number(o.quartos) || 0}" data-valor="${Number(o.valor) || 0}" data-busca="${esc(busca)}"><a href="/imovel/${esc(encodeURIComponent(o.codigo))}"><div class="foto">${
    capa ? `<img src="${esc(capa)}" alt="" width="400" height="300"${n > 1 ? ' loading="lazy"' : ""}>` : '<span class="semfoto">Peça as fotos ao Rodrigo</span>'
  }<span class="selo">${FAIXA[modo(o)]}${o.tipo ? ` · ${esc(o.tipo)}` : ""}</span></div><div class="info"><p class="valor">${preco ? `${esc(preco)}${sufixo(o.modalidade) ? `<small>${sufixo(o.modalidade)}</small>` : ""}` : "Sob consulta"}</p><h2>${esc(o.titulo)}</h2>${lugar(o) ? `<p class="lugar">${icone("local")}${esc(lugar(o))}</p>` : ""}</div>${fatos.length ? `<ul class="fatos">${fatos.join("")}</ul>` : ""}</a></li>`;
}

/** lista: null quando o banco não respondeu. */
export function paginaDoCatalogo(lista, origem) {
  const todos = lista || [];
  const modos = [
    ["comprar", "Comprar"],
    ["alugar", "Alugar"],
    ["temporada", "Temporada"],
  ].filter(([k]) => todos.some((o) => modo(o) === k));
  // A cidade entra no título só quando todos os imóveis são dela
  const cidades = [...new Set(todos.map((o) => (o.cidade || "").trim()).filter(Boolean))];
  const onde = cidades.length === 1 ? ` em ${cidades[0]}` : "";
  const oque = { comprar: "à venda", alugar: "para alugar", temporada: "para temporada" };
  const titulo = `Imóveis ${modos.length ? modos.map(([k]) => oque[k]).join(" e ").replace(/ e (?=.* e )/, ", ") : "com Rodrigo Amaral"}${onde}`;
  const resumo = `${titulo}, com ${CORRETOR.nome}, corretor de imóveis ${CORRETOR.creci}. Veja fotos, preços e marque uma visita.`;
  const procuro = zap("Olá! Não achei no site o imóvel que procuro. Estou procurando: ");
  const anunciar = zap("Olá! Quero vender ou alugar o meu imóvel.");
  const insta = `https://ig.me/m/${CORRETOR.instagram}`;
  return moldura({
    titulo: `${titulo} | Rodrigo Amaral`,
    script: "catalogo",
    catalogo: true,
    inicio: true,
    meta: metas([
      ["description", resumo, "name"],
      ["og:type", "website"],
      ["og:locale", "pt_BR"],
      ["og:site_name", "Rodrigo Amaral, corretor de imóveis"],
      ["og:title", titulo],
      ["og:description", "Veja fotos, preços e marque uma visita com Rodrigo Amaral."],
      ["og:url", origem + "/"],
      // Link do site: arte com a logomarca. A foto do imóvel fica para o link de cada imóvel
      ["og:image", `${origem}/assets/site.jpg`],
      ["og:image:type", "image/jpeg"],
      ["og:image:width", "1200"],
      ["og:image:height", "630"],
      ["og:image:alt", "Rodrigo Amaral, corretor de imóveis em Campo Grande"],
      ["twitter:card", "summary_large_image", "name"],
    ]),
    barra: `<a class="botao cheio" href="${esc(procuro)}" rel="noopener">${icone("zap")}WhatsApp</a><a class="botao" href="${insta}" rel="noopener">Instagram</a>`,
    corpo: `<div class="abre"><div class="faixa"><h1>${esc(titulo)}</h1>${
      todos.length > 1 && modos.length > 1
        ? `<fieldset class="modos busca" aria-label="Comprar ou alugar">${[["", "Todos", todos.length], ...modos.map(([k, t]) => [k, t, todos.filter((o) => modo(o) === k).length])].map(([k, t, n]) => `<label><input type="radio" name="modo" value="${k}"${k ? "" : " checked"}><span>${t}<small>${n}</small></span></label>`).join("")}</fieldset>`
        : ""
    }</div></div>${
      todos.length > 1
        ? `<div class="filtros busca" role="search"><div class="faixa"><label class="campo">${icone("lupa")}<input type="search" id="texto" placeholder="Bairro ou código" aria-label="Buscar por bairro, tipo ou código" autocomplete="off"></label><details class="mais"><summary>${icone("ajustes")}<span>Filtros</span><b id="ativos" hidden></b></summary><div class="painel"><fieldset class="chips" aria-label="Quartos"><legend>Quartos</legend>${[["0", "Todos"], ["1", "1+"], ["2", "2+"], ["3", "3+"], ["4", "4+"]].map(([v, t]) => `<label><input type="radio" name="quartos" value="${v}"${v === "0" ? " checked" : ""}><span>${t}</span></label>`).join("")}</fieldset><label class="ordem">Ordenar<select id="ordem">${[["", "Mais recentes"], ["menor", "Menor preço"], ["maior", "Maior preço"]].map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label></div></details></div></div>`
        : ""
    }
<div class="faixa">${
      todos.length
        ? `<p class="contagem" id="contagem" role="status">${todos.length === 1 ? "1 imóvel disponível" : `${todos.length} imóveis disponíveis`}</p><ul class="grade" id="grade">${todos.map(cartao).join("")}</ul><p class="nada" id="nada" hidden>Nenhum imóvel com esses filtros agora. Tire algum filtro ou conte ao Rodrigo o que você procura.</p>`
        : `<div class="vazio"><p>${lista ? "Os imóveis estão sendo atualizados. Conte ao Rodrigo o que você procura, que ele manda as opções." : "Não consegui abrir os imóveis agora. Atualize a página em instantes ou chame o Rodrigo."}</p></div>`
    }</div>
<div class="pedir"><div class="faixa"><div><h2>Não achou o que procura?</h2><p>Diga o bairro, o tipo e quanto pode pagar. O Rodrigo procura para você.</p><a class="botao cheio" href="${esc(procuro)}" rel="noopener">${icone("zap")}Contar o que procuro</a></div>
<div><h2>Quer vender ou alugar seu imóvel?</h2><p>Conte onde fica e como ele é. O Rodrigo explica os próximos passos.</p><a class="botao" href="${esc(anunciar)}" rel="noopener">Anunciar meu imóvel</a></div></div></div>
${RODAPE(`${CORRETOR.nome}, ${CORRETOR.creci}. Preço e disponibilidade podem mudar.`)}`,
  });
}

const trilho = (lista) =>
  `<div class="trilho">${lista
    .map(
      (o) =>
        `<a href="/imovel/${esc(encodeURIComponent(o.codigo))}"><img src="${esc(https(o.capa))}" alt="" loading="lazy"><div><b>${esc(dinheiro(o.valor) ? dinheiro(o.valor) + sufixo(o.modalidade) : "Sob consulta")}</b><p>${esc(o.titulo)}</p><span>${esc(lugar(o))}</span></div></a>`,
    )
    .join("")}</div>`;

export function paginaDoImovel(i, origem, catalogo = null) {
  const venda = !["Locação anual", "Temporada"].includes(i.modalidade);
  const valor = dinheiro(i.valor);
  const preco = `<p class="valor">${valor ? `${esc(valor)}${sufixo(i.modalidade) ? `<small>${sufixo(i.modalidade)}</small>` : ""}` : "Valor sob consulta"}</p>`;
  const bairro = [i.bairro, i.cidade].filter(Boolean).join(", ");
  const local = [bairro, i.uf].filter(Boolean).join(" - ");
  const d = lerDescricao(i.descricao, !!valor);
  const fotos = [...new Set([i.capa, ...(Array.isArray(i.fotos) ? i.fotos : [])].map(https))].filter(Boolean);
  const link = `${origem}/imovel/${encodeURIComponent(i.codigo)}`;
  const area = Number(i.area) || 0;
  const f = i.detalhes && typeof i.detalhes === "object" ? i.detalhes : {};
  aplicarFicha(d, f);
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
  const meta = metas([
    ["description", resumo, "name"],
    ["og:type", "website"],
    ["og:locale", "pt_BR"],
    ["og:site_name", "Rodrigo Amaral, corretor de imóveis"],
    ["og:title", i.titulo],
    ["og:description", resumo],
    ["og:url", link],
    ["og:image", fotos[0] || `${origem}/assets/site.jpg`],
    ["og:image:alt", i.titulo],
    ["twitter:card", "summary_large_image", "name"],
  ]);

  const ref = `imóvel cód. ${i.codigo}`;
  const falar = zap(`Olá! Quero saber mais sobre o ${ref}: ${link}`);
  const visitar = zap(`Olá! Quero marcar uma visita ao ${ref}: ${link}`);
  const simular = zap(`Olá! Quero uma simulação de financiamento do ${ref}: ${link}`);
  const bt = (href, ic, texto, cheio) => `<a class="botao${cheio ? " cheio" : ""}" href="${esc(href)}" rel="noopener">${ic ? icone(ic) : ""}${texto}</a>`;
  const ponto = Number(i.ponto?.lat) && Number(i.ponto?.lng) ? i.ponto : null;
  const maps = encodeURIComponent(ponto ? `${Number(ponto.lat)},${Number(ponto.lng)}` : [bairro, i.uf || (/^campo grande$/i.test(i.cidade || "") ? "MS" : ""), "Brasil"].filter(Boolean).join(", "));
  const linhas = quadroDeDetalhes(f);
  const outros = (Array.isArray(i.outros) ? i.outros : []).filter((o) => https(o.capa));

  return moldura({
    titulo: `${i.titulo} | Rodrigo Amaral`,
    catalogo: !!catalogo,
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
${linhas.length ? `<section><h2>Detalhes</h2><dl class="ficha">${linhas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></section>` : ""}
${d.texto.length ? `<section class="prosa"><h2>Sobre o imóvel</h2>${d.texto.map((t) => `<p>${esc(t)}</p>`).join("")}</section>` : ""}
${bairro ? `<section><h2>${i.endereco ? "Localização" : "Região"}</h2><iframe class="mapa" title="Mapa da região: ${esc(bairro)}" loading="lazy" src="https://www.google.com/maps?q=${maps}&amp;z=${ponto?.exato ? 17 : ponto ? 15 : 14}&amp;hl=pt-BR&amp;output=embed"></iframe><p class="nota">${f.reference ? esc(f.reference) + ". " : d.local.length ? esc(d.local.join(". ")) + ". " : ""}${i.endereco ? `${esc(i.endereco)}, ${esc(bairro)}.` : "O mapa mostra a região aproximada. O endereço é combinado ao marcar a visita."}</p></section>` : ""}
</div>
<aside class="lado" aria-label="Contato"><p class="tipo">${esc(tipo)}</p>${preco}<div class="contato">
<div class="corretor"><img src="/logo-rodrigo-amaral.webp" alt="" width="64" height="64" loading="lazy"><div><b>${CORRETOR.nome}</b><span>Corretor de imóveis<br>${CORRETOR.creci}</span></div></div>
<div class="acoes">${bt(falar, "zap", "Chamar no WhatsApp", true)}${bt(visitar, "visita", "Marcar visita")}${venda ? bt(simular, "", "Pedir simulação de financiamento") : ""}${bt(`https://ig.me/m/${CORRETOR.instagram}`, "", "Chamar no Instagram")}</div></div></aside></div>
${
  outros.length
    ? `<div class="outros"><div class="faixa"><h2>Outros imóveis com o Rodrigo</h2>${trilho(outros)}</div></div>`
    : ""
}
${RODAPE("Preço e disponibilidade podem mudar. Confirme com o Rodrigo.")}`,
  });
}

export function semImovel({ codigo = "", catalogo = null, falha = false } = {}) {
  const outros = (catalogo || []).filter((o) => https(o.capa)).slice(0, 4);
  const falar = zap(`Olá! Procuro um imóvel${codigo ? ` e abri o link do cód. ${codigo}` : ""}.`);
  return moldura({
    titulo: "Imóvel | Rodrigo Amaral",
    catalogo: !!catalogo,
    barra: `<a class="botao cheio" href="${esc(falar)}" rel="noopener">${icone("zap")}WhatsApp</a><a class="botao" href="https://ig.me/m/${CORRETOR.instagram}" rel="noopener">Instagram</a>`,
    corpo: falha
      ? `<div class="faixa vazio"><h1>Não consegui abrir o imóvel agora</h1><p>Atualize a página em instantes ou chame o Rodrigo, que ele manda as fotos.</p></div>`
      : `<div class="faixa vazio"><h1>Este imóvel não está mais disponível</h1><p>Chame o Rodrigo: ele mostra opções parecidas com o que você procura.</p></div>${outros.length ? `<div class="outros"><div class="faixa"><h2>Imóveis disponíveis agora</h2>${trilho(outros)}</div></div>` : ""}`,
  });
}
