// Página pública do imóvel e o link que vai para o cliente
import assert from "node:assert/strict";
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { default: abrir } = await import("../netlify/edge-functions/imovel.js");
const c = await import("../dist/core.js");

let banco, pedido;
globalThis.fetch = async (url, init) => ((pedido = JSON.parse(init.body)), banco());
const imovel = {
  codigo: "112", titulo: 'Casa <script>alert("x")</script>', tipo: "Casa", modalidade: "Comprar", bairro: "Santa Emília",
  outros: [{ codigo: "9", titulo: "<b>x", capa: "https://f/9.jpg", valor: 1800, modalidade: "Locação anual" }, { codigo: "8", capa: "javascript:1" }],
  cidade: "Campo Grande", valor: 270000, quartos: 2, banheiros: 1, area: 74.4,
  descricao: "🏡 CASA À VENDA NO CENTRO\n✨ Destaques do imóvel:\n✅ Quintal *amplo*\n• 1 suíte e espaço para 2 carros\nCasa bem cuidada.\nRodrigo Amaral – Corretor de Imóveis\nLigue (67) 99999-8888\nEntre em contato e agende sua visita!\nCondomínio: R$ 300 · IPTU: R$ 900\n\nTerreno 1.250 m² · Mobiliado · Piscina\n💰 Valor: R$ 315.000\n💰 Aluguel: R$ 1.800,00/mês\nVeja em https://imovon.com.br/x",
  capa: "https://f/1.jpg", fotos: ["https://f/1.jpg", "https://f/2.jpg", "javascript:alert(1)"],
};
const ver = async (caminho) => {
  const r = await abrir(new Request("https://site.app" + caminho));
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

const p = { title: "Casa", code: "A 1", price: 1, status: "Disponível", intent: "Comprar", url: "https://imovon.com.br/x" };
assert(!/https?:/.test(c.listingText(p))); // sem site, nenhum link; o de origem nunca sai
c.setSite("https://site.app/");
assert(c.listingText(p).endsWith(" https://site.app/imovel/A%201"));
assert(!/https?:/.test(c.listingText({ ...p, status: "Vendido" })));
console.log("Cliente recebe a página do imóvel, nunca o anúncio de origem");
