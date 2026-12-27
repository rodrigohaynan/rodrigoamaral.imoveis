import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
const pasta = "supabase/functions/importar-imovel/";
const { extrairPagina, extrairTexto } = await import(resolve("dist/extrair.js"));
const { validarEndereco, abrir, lerCorpo, tipoDaImagem } = await import(resolve(pasta + "rede.js"));
const { lerImovon, codigoDoAnuncio } = await import(resolve(pasta + "imovon.js"));

assert.equal(readFileSync("dist/extrair.js", "utf8"), readFileSync(pasta + "extrair.js", "utf8"), "copie dist/extrair.js para a função");

// Página no formato do InfoImóveis: valor antes do rótulo e fotos também no JSON embutido
const foto = "https://static.infoimoveis.com.br/redim/1024/s3/imoveis/656376/1764884005_";
const info = extrairPagina(
  `<head><title>Casa-Térrea 3 dormitórios 6 vagas à Venda em Jardim Exemplo, Campo Grande MS</title>
  <meta property="og:image" content="${foto.replace("1024", "1600")}52232.jpg"></head>
  <img src="/header/logo.webp"><img src="${foto}52232.jpg"><img src="${foto}61649.jpg">
  <h1>Casa ampla com 3 suítes</h1><p>R$ 1.200.000,00</p><p>Valor do m²</p><b>R$ 4.398,83/m²</b>
  <p>480 m²</p><p>Área total</p><p>272,80 m²</p><p>Área construída</p><p>3</p><p>Quartos</p><p>6</p><p>Banheiros</p><p>6</p><p>Vagas</p>
  <p>Imóvel de exemplo com garagem coberta, cozinha ampla e piscina. Contato (67) 99999-1234, CRECI 12345, fulana@exemplo.com.</p>
  <script>push("{\\"fotos\\":[{\\"a\\":\\"1764884005_99999.jpg\\"},{\\"a\\":\\"s3/imoveis/111111/1764884005_77777.jpg\\"}]}")</script>`,
  "https://www.infoimoveis.com.br/imovel/venda-casa-terrea-ms-campo-grande-jardim-exemplo/656376",
);
const { title, notes, ...dados } = info.ficha;
assert.deepEqual(dados, {
  type: "Casa",
  intent: "Comprar",
  price: 1200000,
  city: "Campo Grande",
  neighborhood: "Jardim Exemplo",
  beds: 3,
  baths: 6,
  area: 273,
  uf: "MS",
  details: { suites: 3, parking: 6, landArea: 480, features: ["Piscina"] },
});
assert(/3 suítes/.test(notes) && /Terreno 480 m²/.test(notes));
assert(!/99999-1234|12345|@/.test(notes)); // contato de quem anunciou não vai para o cliente
assert.equal(info.fotos.length, 3);
assert(info.fotos.every((f) => f.includes("/656376/")));
console.log("Página com valor antes do rótulo, contatos removidos e fotos só do anúncio");

// Descrição que só existe no JSON da página, com texto do portal por perto
for (const corpo of [
  String.raw`<script>push([1,"{\"children\":\"Casa muito bem localizada, com garagem coberta, sala de estar, cozinha ampla, lavanderia e tr\u00eas su\u00edtes com arm\u00e1rios.\\nFica em rua tranquila. (67) 99999-1234\"}"])</script>`,
  `<script>push([1,"2a:T1f4,Casa muito bem localizada, com garagem coberta, sala de estar, cozinha ampla, lavanderia e três suítes com armários. Fica em rua tranquila.2b:[1]"])</script>`,
]) {
  const { ficha } = extrairPagina(
    `<h1>Casa no Centro</h1><p>R$ 300.000</p><p>Simule e descubra as melhores condições para realizar seu sonho com o simulador financeiro do portal, é rápido e gratuito.</p>${corpo}`,
    "https://p.com/imovel/1",
  );
  assert(/^Casa muito bem localizada/.test(ficha.notes) && /três suítes/.test(ficha.notes) && /rua tranquila/.test(ficha.notes), ficha.notes);
  assert(!/Simule|99999|2b:/.test(ficha.notes), ficha.notes);
}
console.log("Descrição embutida no código da página");

const rotulo = extrairPagina(
  `<script type="application/ld+json">{"@type":"Product","image":["https://c.com/a/u1/f1.jpg","https://c.com/a/u2/f2.jpg"],"offers":{"price":"2500.00"}}</script>
  <h1>Apartamento para alugar no Centro</h1><p>Centro, Dourados - MS</p><p>Quartos</p><p>2</p><p>Banheiros</p><p>1</p><p>Área útil</p><p>65 m²</p><p>Área total</p><p>80 m²</p>
  <h2>Imóveis semelhantes</h2><p>R$ 99.000 9 quartos</p><img src="https://c.com/b/outra.jpg">`,
  "https://c.com/apto",
);
assert.deepEqual(
  [rotulo.ficha.price, rotulo.ficha.beds, rotulo.ficha.baths, rotulo.ficha.area, rotulo.ficha.intent, rotulo.ficha.city],
  [2500, 2, 1, 65, "Locação anual", "Dourados"],
);
assert.deepEqual(rotulo.fotos, ["https://c.com/a/u1/f1.jpg", "https://c.com/a/u2/f2.jpg"]);
console.log("Página com rótulo antes do valor e anúncios parecidos ignorados");

const legenda = extrairTexto(
  "🏡 CASA À VENDA NO TIRADENTES!\n✅ 3 quartos, sendo 1 suíte\n✅ 2 banheiros\n✅ Área construída: 120m²\n✅ Terreno: 250m²\nEntrada de R$ 20 mil\n💰 R$ 450 mil\n📍 Tiradentes, Campo Grande/MS\n📲 (67) 99313-1112",
);
assert.deepEqual(
  [legenda.title, legenda.price, legenda.beds, legenda.baths, legenda.area, legenda.neighborhood, legenda.city],
  ["Casa à Venda no Tiradentes", 450000, 3, 2, 120, "Tiradentes", "Campo Grande"],
);
const aluguel = extrairTexto("Alugo apartamento com dois quartos no Centro\nValor: 1.800,00 + condomínio R$ 350\nCampo Grande - MS");
assert.deepEqual([aluguel.price, aluguel.beds, aluguel.intent, aluguel.neighborhood], [1800, 2, "Locação anual", "Centro"]);
assert.equal(extrairTexto("Chácara por R$ 1,2 milhão").price, 1200000);
console.log("Legenda de Instagram vira ficha");

for (const ruim of ["", "file:///etc/passwd", "https://127.0.0.1/", "https://[::1]/", "https://2130706433/", "https://localhost/", "https://banco.internal/", "https://site.com:8080/", "https://a:b@site.com/", "https://169.254.169.254/latest"])
  assert.throws(() => validarEndereco(ruim), { codigo: "link" }, ruim);
assert.throws(() => validarEndereco("https://www.instagram.com/p/abc/"), { codigo: "rede_social" });
assert.equal(validarEndereco("http://site.com.br/x").href, "https://site.com.br/x");
const responde = (status, headers = {}, body = null) => async () => new Response(body, { status, headers });
await assert.rejects(abrir(new URL("https://site.com/"), "*/*", responde(302, { location: "http://127.0.0.1/" })), { codigo: "link" });
await assert.rejects(abrir(new URL("https://site.com/"), "*/*", responde(403)), { codigo: "bloqueado" });
await assert.rejects(lerCorpo(new Response("x".repeat(50)), 10), { codigo: "grande" });
assert.equal(tipoDaImagem(new TextEncoder().encode("<html>")), "");
assert.equal(tipoDaImagem(readFileSync("dist/assets/p1.webp")), "image/webp");
console.log("Endereços internos, redirecionamentos e arquivos falsos barrados");

const uuid = "0f8fad5b-d9cb-469f-a165-70867728950e";
const compacta = (id) => {
  const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  let n = BigInt("0x" + id.replaceAll("-", "")), s = "";
  while (n) (s = letras[Number(n % 64n)] + s), (n /= 64n);
  return s.padStart(22, "A");
};
assert.equal(codigoDoAnuncio(`/imovel/casa-campo-grande-ms--${compacta(uuid)}`), uuid);
assert.equal(codigoDoAnuncio(`/imovel/${uuid}`), uuid);
assert.equal(codigoDoAnuncio("/imoveis"), "");
const falso = async (url) => {
  const u = String(url);
  if (u.endsWith("imovon.com.br/")) return new Response('<script src="/assets/index-a.js"></script>');
  if (u.endsWith(".js")) return new Response('x="https://abcdefghijklmnopqrst.supabase.co",k="sb_publishable_abcdefghijklmnopqrstuv"');
  assert(u.includes(`id=eq.${uuid}`) && u.includes("status=eq.publicado"));
  return Response.json([
    { title: "Sobrado novo", price: 700000, purpose: "venda", description: "Lindo", property: { property_type: "Casa", property_subtype: "sobrado", city: "Campo Grande", neighborhood: "Centro", bedrooms: 3, suites: 1, bathrooms: 2, parking_spaces: 2, total_area: 300, built_area: 180 }, photos: [{ storage_path: "u/b.jpg", sort_order: 1 }, { storage_path: "u/a 1.jpg", sort_order: 2, is_cover: true }] },
  ]);
};
const im = await lerImovon(new URL(`https://imovon.com.br/imovel/casa-${compacta(uuid)}`), falso);
assert.deepEqual([im.ficha.type, im.ficha.price, im.ficha.beds, im.ficha.area], ["Sobrado", 700000, 3, 180]);
assert.equal(im.fotos[0], "https://abcdefghijklmnopqrst.supabase.co/storage/v1/object/public/property-photos/u/a%201.jpg");
const { fichaDoImovon } = await import(resolve(pasta + "imovon.js"));
const suite = (title) => fichaDoImovon({ title, property: { bedrooms: 1, suites: 1 } }, "https://x").ficha.beds;
assert.equal(suite("Casa 2 quartos (1 suíte)"), 2);
assert.equal(suite("Casa no Centro"), 1);
console.log("Anúncio do IMOVON lido com a capa primeiro");
