import assert from "node:assert/strict";
import { resolve } from "node:path";
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { phoneKey, formatPhone, propertyFrom, clientFrom, fillFromBot, default: cloud } = await import(
  resolve("dist/cloud.js")
);

assert.equal(cloud.configured, false); // sem variáveis, o site publicado é só demonstração
assert.equal(phoneKey("5567991112222"), phoneKey("(67) 99111-2222"));
assert.equal(phoneKey("556791112222"), phoneKey("67 99111-2222")); // com e sem o nono dígito
assert.notEqual(phoneKey("5511991112222"), phoneKey("67991112222"));
assert.equal(phoneKey("123"), "");
assert.equal(phoneKey("ig:17841400000000000"), ""); // id do Instagram não é telefone
assert.equal(formatPhone("ig:17841400000000000"), "");
assert.equal(formatPhone("5567991112222"), "(67) 99111-2222");
console.log("Telefones reconhecidos em qualquer formato");

const fill = (dados) => {
  const l = clientFrom({ id: "1", nome: "Teste", etapa: "Novo contato", dados: {} });
  fillFromBot(l, dados);
  return l;
};
for (const [faixa, valor] of [
  ["Até R$ 250 mil", 250000],
  ["R$ 250 a 500 mil", 500000],
  ["R$ 500 mil a 1 milhão", 1000000],
  ["Até R$ 1.500", 1500],
  ["R$ 1.500 a 3.000", 3000],
  ["Acima de R$ 1 milhão", 0],
])
  assert.equal(fill({ faixa }).budget, valor, faixa);
const l = fill({ interesse: "Alugar imóvel", quartos: "2 quartos", fin_cpf: "00000000191", fin_renda: "5000" });
assert.equal(l.intent, "Locação anual");
assert.equal(l.beds, 2);
assert.equal(l.stage, "Qualificado");
assert(!JSON.stringify(l).includes("00000000191"));
console.log("Respostas do robô preenchem a ficha sem copiar CPF");

const base = { id: "1", codigo: "1", titulo: "Casa", finalidade: "venda", valor: "100.00" };
assert.equal(propertyFrom({ ...base, ativo: true, crm: {} }).status, "Disponível");
assert.equal(propertyFrom({ ...base, ativo: false, crm: { status: "Disponível" } }).status, "Indisponível");
assert.equal(propertyFrom({ ...base, ativo: false, crm: { status: "Reservado" } }).status, "Reservado");
console.log("Imóvel pausado no Cotidiana Atende sai das sugestões do CRM");
{
  const { financeOf } = await import("../dist/cloud.js");
  assert.deepEqual(
    financeOf([
      { dados: { fin_renda: "9000", fin_fgts: "Sim", tipo: "Casa" } },
      { dados: { fin_renda: "11000", fin_fgts: "", fin_cidade_qual: "Outra" } },
    ]),
    { fin_renda: "11000" },
  );
  console.log("Dados da simulação: vale o mais recente, e campo apagado não volta");
}
{
  const { foldReactions } = await import("../dist/cloud.js");
  const lista = foldReactions([
    { from: "lia", text: "Confirmado", wamid: "w1" },
    { from: "client", text: "Mensagem", wamid: "w2", reactsTo: "w1", emoji: "❤️" },
    { from: "client", text: "Mensagem", wamid: "w3", reactsTo: "antiga", emoji: "👍" },
  ]);
  assert.equal(lista.length, 1); // não vira mensagem nem deixa a conversa pendente
  assert.equal(lista[0].reaction, "❤️");
  assert.equal(foldReactions([...lista, { reactsTo: "w1", emoji: "" }])[0].reaction, "");
  console.log("Reação aparece no balão, não como mensagem");
}
