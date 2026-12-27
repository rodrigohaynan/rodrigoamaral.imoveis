// Página pública do imóvel e o link que vai para o cliente
import assert from "node:assert/strict";
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { default: abrir } = await import("../netlify/edge-functions/site.js");
const c = await import("../dist/core.js");

let banco, pedido;
let lista = null;
globalThis.fetch = async (url, init) => {
  if (url.endsWith("catalogo_publico")) return lista ? Response.json(lista) : new Response("", { status: 404 });
  pedido = JSON.parse(init.body);
  return banco();
};
const imovel = {
  codigo: "112", titulo: 'Casa <script>alert("x")</script>', tipo: "Casa", modalidade: "Comprar", bairro: "Santa Emília",
  outros: [{ codigo: "9", titulo: "<b>x", capa: "https://f/9.jpg", valor: 1800, modalidade: "Locação anual" }, { codigo: "8", capa: "javascript:1" }],
  cidade: "Campo Grande", valor: 270000, quartos: 2, banheiros: 1, area: 74.4,
  descricao: "🏡 CASA À VENDA NO CENTRO\n✨ Destaques do imóvel:\n✅ Quintal *amplo*\n• 1 suíte e espaço para 2 carros\nCasa bem cuidada.\nRodrigo Amaral – Corretor de Imóveis\nLigue (67) 99999-8888\nEntre em contato e agende sua visita!\nCondomínio: R$ 300 · IPTU: R$ 900\n\nTerreno 1.250 m² · Mobiliado · Piscina\n💰 Valor: R$ 315.000\n💰 Aluguel: R$ 1.800,00/mês\nVeja em https://imovon.com.br/x",
  capa: "https://f/1.jpg", fotos: ["https://f/1.jpg", "https://f/2.jpg", "javascript:alert(1)"],
};
const ver = async (caminho) => {
  const r = await abrir(new Request((caminho[0] === "/" ? "https://site.app" : "") + caminho), { next: () => new Response("CRM") });
  return [r.status, await r.text(), r.headers];
};
banco = () => Response.json(imovel);
let [status, html, h] = await ver("/imovel/112");
assert.equal(status, 200);
assert.equal(pedido.p_codigo, "112");
assert(!/<script>|javascript:|imovon|315\.000|Aluguel:|99999|NO CENTRO|Destaques|agende sua|Corretor de Imóveis/.test(html));
for (const t of ["<span>Quintal amplo</span>", "<b>1</b><span>suíte<", "<b>2</b><span>vagas<", "1.250 m²", "<li>Mobiliado</li>", "<span>Piscina</span>", "<p>Casa bem cuidada.</p>", "Condomínio: R$ 300"])
  assert(html.includes(t), t);
assert(/R\$\s?270\.000/.test(html) && html.includes("<b>2</b><span>quartos<") && html.includes("<b>1</b><span>banheiro<") && html.includes("74,4 m²"));
assert.equal(html.match(/<img src="https:\/\/f/g).length, 3);
assert(/href="\/imovel\/9"/.test(html) && html.includes("&lt;b&gt;x") && /R\$\s1\.800\/mês/.test(html));
assert(html.includes('<meta property="og:image" content="https://f/1.jpg">'));
assert(html.includes('content="https://site.app/imovel/112"'));
assert(h.get("content-security-policy").startsWith("default-src 'none'"));
banco = () => Response.json(null);
[status, html] = await ver("/imovel/999");
assert(status === 404 && html.includes("não está mais disponível"));
assert.equal((await ver("/imovel/%E0%A4%A"))[0], 404);
console.error = () => {};
banco = () => new Response("", { status: 500 });
[status, html] = await ver("/imovel/112");
assert(status === 503 && html.includes("Atualize a página"));

// Catálogo
assert.equal((await ver("/"))[1], "CRM"); // sem a função no banco, a página inicial continua sendo o CRM
banco = () => Response.json(imovel);
assert(!(await ver("/imovel/112"))[1].includes("Ver todos"));
lista = [
  { codigo: "112", titulo: "Casa <b>boa</b>", tipo: "Casa", modalidade: "Comprar", bairro: "Santa Emília", cidade: "Campo Grande", valor: 270000, quartos: 2, banheiros: 1, area: 74, capa: "https://f/1.jpg" },
  { codigo: "113", titulo: "Casa", modalidade: "Locação anual", cidade: "Campo Grande", valor: 1800, capa: "javascript:1" },
];
[status, html, h] = await ver("/");
assert.equal(status, 200);
for (const t of ["Imóveis à venda e para alugar em Campo Grande</h1>", "2 imóveis disponíveis", 'href="/imovel/112"', "&lt;b&gt;boa", "santa emilia", "Peça as fotos", 'href="/painel" rel="nofollow">Área do corretor'])
  assert(html.includes(t), t);
assert(!/<b>boa|javascript:|imovon/.test(html));
assert(html.includes("wa.me/5567981037629") && !html.includes("993131112")); // cliente fala com o número do robô
assert(/og:image" content="https:\/\/[^"]+\/assets\/site\.jpg"/.test(html)); // logomarca, não a foto de um imóvel
assert.equal(h.get("x-robots-tag"), "all");
assert.equal((await ver("https://x.netlify.app/"))[2].get("x-robots-tag"), "noindex, nofollow"); // o Google só mostra o domínio próprio
assert((await ver("/imovel/112"))[1].includes("Ver todos"));
banco = () => Response.json(null);
assert((await ver("/imovel/9"))[1].includes("Imóveis disponíveis agora"));
const aviso = await abrir(new Request("https://site.app/?cliente=abc"), {});
assert.equal(aviso.headers.get("location"), "https://site.app/painel?cliente=abc");
lista = [];
assert((await ver("/"))[1].includes("sendo atualizados"));

const p = { title: "Casa", code: "A 1", price: 1, status: "Disponível", intent: "Comprar", url: "https://imovon.com.br/x" };
assert(!/https?:/.test(c.listingText(p))); // sem site, nenhum link; o de origem nunca sai
c.setSite("https://site.app/");
assert(c.listingText(p).endsWith(" https://site.app/imovel/A%201"));
assert(!/https?:/.test(c.listingText({ ...p, status: "Vendido" })));
console.log("Cliente recebe a página do imóvel, nunca o anúncio de origem");
{
  // Ficha completa: aparece no site, vale mais que a descrição e não expõe endereço sem autorização
  lista = null;
  banco = () => Response.json({ ...imovel, detalhes: { suites: 2, condoFee: 350, iptu: 1200, financing: "Sim", features: ["Quintal", "Poço artesiano"], condoName: "<b>Sol" }, ponto: { lat: -20.53, lng: -54.615, exato: false } });
  let [, h1] = await ver("/imovel/112");
  for (const t of ["<b>2</b><span>suítes<", "R$ 350 por mês", "Aceita financiamento", "Poço artesiano", "&lt;b&gt;Sol", "q=-20.53%2C-54.615&amp;z=15", "região aproximada"]) assert(h1.includes(t), t);
  assert.equal(h1.match(/<span>Quintal/g).length, 1);
  banco = () => Response.json({ ...imovel, endereco: "Rua A, 1", ponto: { lat: -20.5, lng: -54.6, exato: true } });
  [, h1] = await ver("/imovel/112");
  assert(h1.includes("Rua A, 1") && h1.includes("z=17") && !h1.includes("aproximada"));
}
