// Página pública do imóvel e o link que vai para o cliente
import assert from "node:assert/strict";
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { default: abrir } = await import("../netlify/edge-functions/imovel.js");
const c = await import("../dist/core.js");

let banco, pedido;
globalThis.fetch = async (url, init) => ((pedido = JSON.parse(init.body)), banco());
const imovel = {
  codigo: "112", titulo: 'Casa <script>alert("x")</script>', tipo: "Casa", modalidade: "Comprar", bairro: "Santa Emília",
  cidade: "Campo Grande", valor: 270000, quartos: 2, banheiros: 1, area: 74.4,
  descricao: "✅ Quintal *amplo*\n💰 Valor: R$ 315.000\n💰 Aluguel: R$ 1.800,00/mês\nVeja em https://imovon.com.br/x",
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
assert(!/<script|javascript:|imovon|315\.000|1\.800/.test(html));
assert(/R\$\s?270\.000/.test(html) && html.includes("2 quartos") && html.includes("1 banheiro<") && html.includes("74,4 m²"));
assert.equal(html.match(/<img src="https:\/\/f/g).length, 2);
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
