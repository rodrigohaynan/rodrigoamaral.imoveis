// HTML da página pública do imóvel. Sem JavaScript: abre rápido em qualquer celular.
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
const varios = (n, um, muitos) => (Number(n) > 0 ? `${Number(n)} ${Number(n) === 1 ? um : muitos}` : "");

/** O texto importado pode trazer preço velho, negrito de WhatsApp e link do anúncio de origem. */
export function limparDescricao(texto, temPreco) {
  return String(texto ?? "")
    .split("\n")
    .filter(
      (l) =>
        !temPreco ||
        !/^[^\p{L}\d]*(valor|preço|aluguel)(\s+(de venda|do imóvel|à vista|total))?\s*:?\s*R\$\s*[\d.,]+(\s*mil)?(\s*\/?\s*(mês|mensais))?[^\p{L}\d]*$/iu.test(l),
    )
    .join("\n")
    .replace(/(https?:\/\/|www\.)\S+/gi, "")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const CSS = `@font-face{font-family:Inter;src:url(/assets/inter.woff2) format("woff2");font-weight:100 900;font-display:swap}
*{box-sizing:border-box;margin:0}
body{font:16px/1.55 Inter,system-ui,sans-serif;color:#122138;background:#f4f6fa;letter-spacing:-.01em;padding-bottom:calc(92px + env(safe-area-inset-bottom))}
a{color:inherit}
header{background:#061424;color:#fff}
header a{display:flex;align-items:center;gap:12px;max-width:1080px;margin:auto;padding:12px 20px;text-decoration:none}
header img{width:46px;height:46px;border-radius:50%}
header b{display:block;font-size:17px;line-height:1.2}header b i{font-style:normal;color:#c1e654}
header small{color:#b9c4d2;font-size:12.5px}
main{max-width:1080px;margin:auto}
.fotos{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;background:#061424;scrollbar-width:none}
.fotos::-webkit-scrollbar{display:none}
.fotos a{flex:0 0 100%;scroll-snap-align:center;position:relative}
.fotos a:not(:only-child){flex-basis:92%}
.fotos a+a{margin-left:4px}
.fotos img{display:block;width:100%;height:min(74vw,460px);object-fit:cover}
.fotos span{position:absolute;right:12px;bottom:12px;background:#061424d9;color:#fff;font-size:13px;padding:3px 10px;border-radius:99px}
.ficha{padding:22px 20px 8px}
.tag{font-size:13.5px;color:#56657a}
h1{font-size:25px;line-height:1.25;letter-spacing:-.03em;margin:6px 0;text-wrap:balance}
.preco{font-size:29px;font-weight:700;letter-spacing:-.035em;color:#1f5f2d;margin-top:14px}
.preco small{font-size:16px;font-weight:500}
.dados{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 22px}
.dados li{background:#fff;border:1px solid #e3e8ef;border-radius:10px;padding:8px 13px;font-weight:560}
.texto{white-space:pre-line;overflow-wrap:anywhere;background:#fff;border:1px solid #e3e8ef;border-radius:16px;padding:18px}
footer{padding:24px 20px;color:#56657a;font-size:13.5px}
.falar{position:fixed;inset:auto 0 0;background:#fff;border-top:1px solid #e3e8ef;padding:12px 20px calc(12px + env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center}
.falar a{flex:1;max-width:320px;min-height:52px;display:grid;place-items:center;text-align:center;border-radius:13px;text-decoration:none;font-weight:650;border:1px solid #cfd7e1;background:#fff}
.falar a:first-child{background:#c1e654;border-color:#c1e654}
a:focus-visible{outline:3px solid #30703b;outline-offset:2px}
.vazio{padding:56px 20px;text-align:center}.vazio p{max-width:42ch;margin:10px auto;color:#56657a}
@media(min-width:900px){.fotos{border-radius:0 0 18px 18px}.fotos a:not(:only-child){flex-basis:62%}.ficha{padding:28px 0 8px}footer{padding:24px 0}h1{font-size:31px}}`;

function moldura({ titulo, meta = "", corpo, texto }) {
  const zap = `https://wa.me/${CORRETOR.whatsapp}?text=${encodeURIComponent(texto)}`;
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="theme-color" content="#061424">
${meta}<link rel="icon" type="image/png" href="/favicon.png?v=2" sizes="96x96"><link rel="apple-touch-icon" href="/assets/apple-180.png">
<style>${CSS}</style></head><body>
<header><a href="https://www.instagram.com/${CORRETOR.instagram}/" rel="noopener"><img src="/logo-rodrigo-amaral.webp" alt="" width="46" height="46"><span><b>Rodrigo <i>Amaral</i></b><small>Corretor de imóveis · ${CORRETOR.creci}</small></span></a></header>
<main>${corpo}</main>
<nav class="falar" aria-label="Falar com o corretor"><a href="${esc(zap)}" rel="noopener">WhatsApp</a><a href="https://ig.me/m/${CORRETOR.instagram}" rel="noopener">Instagram</a></nav>
</body></html>`;
}

export function paginaDoImovel(i, origem) {
  const aluguel = i.modalidade === "Locação anual",
    temporada = i.modalidade === "Temporada";
  const valor = Number(i.valor) > 0
    ? Number(i.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
    : "";
  const sufixo = valor && (aluguel ? "/mês" : temporada ? "/diária" : "");
  const local = [i.bairro, [i.cidade, i.uf].filter(Boolean).join("/")].filter(Boolean).join(", ");
  const dados = [
    varios(i.quartos, "quarto", "quartos"),
    varios(i.banheiros, "banheiro", "banheiros"),
    Number(i.area) > 0 ? `${Number(i.area).toLocaleString("pt-BR")} m²` : "",
  ].filter(Boolean);
  const fotos = [...new Set([i.capa, ...(Array.isArray(i.fotos) ? i.fotos : [])].map(https))].filter(Boolean);
  const link = `${origem}/imovel/${encodeURIComponent(i.codigo)}`;
  const resumo = [valor ? valor + sufixo : "Valor sob consulta", ...dados, local].filter(Boolean).join(" · ");
  const capa = fotos[0] || `${origem}/assets/compartilhar.jpg`;
  const descricao = limparDescricao(i.descricao, !!valor);
  const meta = [
    ["description", resumo, "name"],
    ["og:type", "website"],
    ["og:locale", "pt_BR"],
    ["og:site_name", "Rodrigo Amaral, corretor de imóveis"],
    ["og:title", i.titulo],
    ["og:description", resumo],
    ["og:url", link],
    ["og:image", capa],
    ["og:image:alt", i.titulo],
    ["twitter:card", "summary_large_image", "name"],
  ]
    .map(([k, v, attr = "property"]) => `<meta ${attr}="${k}" content="${esc(v)}">\n`)
    .join("");
  const galeria = fotos
    .map(
      (f, n) =>
        `<a href="${esc(f)}"><img src="${esc(f)}" alt="Foto ${n + 1} de ${fotos.length}: ${esc(i.titulo)}"${n ? ' loading="lazy"' : ' fetchpriority="high"'}>${fotos.length > 1 ? `<span>${n + 1}/${fotos.length}</span>` : ""}</a>`,
    )
    .join("");
  return moldura({
    titulo: `${i.titulo} · Rodrigo Amaral`,
    meta,
    texto: `Olá, Rodrigo! Quero saber mais sobre o imóvel cód. ${i.codigo}: ${link}`,
    corpo: `${galeria ? `<div class="fotos" tabindex="0" role="region" aria-label="Fotos do imóvel">${galeria}</div>` : ""}
<div class="ficha"><p class="tag">${esc([i.tipo, aluguel ? "para alugar" : temporada ? "para temporada" : "à venda"].filter(Boolean).join(" "))} · Cód. ${esc(i.codigo)}</p>
<h1>${esc(i.titulo)}</h1>${local ? `<p>${esc(local)}</p>` : ""}
<p class="preco">${valor ? `${esc(valor)}${sufixo ? `<small>${sufixo}</small>` : ""}` : "Valor sob consulta"}</p>
${dados.length ? `<ul class="dados">${dados.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : ""}
${descricao ? `<div class="texto">${esc(descricao)}</div>` : ""}</div>
<footer>Preço e disponibilidade podem mudar. Confirme com ${CORRETOR.nome}.</footer>`,
  });
}

export function semImovel(codigo = "", falha = false) {
  return moldura({
    titulo: "Imóvel · Rodrigo Amaral",
    texto: `Olá, Rodrigo! Procuro um imóvel${codigo ? ` e abri o link do cód. ${codigo}` : ""}.`,
    corpo: falha
      ? `<div class="vazio"><h1>Não consegui abrir o imóvel agora</h1><p>Atualize a página em instantes ou chame o Rodrigo, que ele manda as fotos.</p></div>`
      : `<div class="vazio"><h1>Este imóvel não está mais disponível</h1><p>Chame o Rodrigo: ele mostra opções parecidas com o que você procura.</p></div>`,
  });
}
