// Ficha completa do imóvel: leitura dos campos, coordenadas e o que vem da descrição
import assert from "node:assert/strict";
const f = await import("../dist/ficha.js");
assert.deepEqual(f.lerCoordenadas("-20.53204, -54.61313"), { lat: -20.53204, lng: -54.61313 });
assert.deepEqual(f.lerCoordenadas("https://www.google.com/maps/place/X/@-20.5,-54.6,17z/data=!3m1!4b1!4m6!3d-20.532047!4d-54.613134"), { lat: -20.532047, lng: -54.613134 });
assert.deepEqual(f.lerCoordenadas("https://maps.google.com/?q=-20.532%2C-54.613"), { lat: -20.532, lng: -54.613 });
assert.equal(f.lerCoordenadas("https://maps.app.goo.gl/abc"), null);
assert.equal(f.lerCoordenadas("48.8584, 2.2945"), null); // fora do Brasil
assert.equal(f.lerCoordenadas(", "), null);
const { details, internal } = f.lerFicha({ d_suites: "1", d_landArea: "1.250,5", d_condoFee: "1.200", d_pets: "Sim", d_floor: "", "feat:Piscina": "on", moreFeatures: "Horta, Piscina", lat: "-20.5321", lng: "-54.6131", geo: "rua", x_minPrice: "250.000", x_owner: " Ana " });
assert.deepEqual(details, { suites: 1, landArea: 1250.5, condoFee: 1200, pets: "Sim", features: ["Piscina", "Horta"], lat: -20.5321, lng: -54.6131, geo: "rua" });
assert.deepEqual(internal, { minPrice: 250000, owner: "Ana" });
const s = f.sugerir({ title: "Casa", notes: "2 suítes\nEspaço para 2 carros\nTerreno com 360 m²\nChurrasqueira\nAceita financiamento pelo Minha Casa Minha Vida" });
assert.deepEqual([s.suites, s.parking, s.landArea, s.financing, s.mcmv, s.features], [2, 2, 360, "Sim", "Sim", ["Churrasqueira"]]);
assert.equal(f.sugerir({ title: "x", notes: "2 suítes", details: { suites: 1 } }), null);
// Rua com número: pede ao mapa a casa certa e prefere o bairro informado
let url;
globalThis.fetch = async (u) => ((url = new URL(u)), Response.json([{ lat: "-20.1", lon: "-54.1", display_name: "Rua das Flores, Centro" }, { lat: "-20.5320476", lon: "-54.6131346", display_name: "Rua das Flores, Nashville" }]));
assert.deepEqual(await f.localizar({ address: "Rua das Flores, 41", neighborhood: "Jardim Nashville", city: "Campo Grande", uf: "MS" }), { lat: -20.532048, lng: -54.613135, geo: "rua" });
assert.equal(url.searchParams.get("street"), "41 Rua das Flores");
console.log("Ficha do imóvel: tudo certo");
