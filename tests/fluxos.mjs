import assert from "node:assert/strict";
import { resolve } from "node:path";
let saved = null;
globalThis.localStorage = {
  getItem() {
    return saved;
  },
  setItem(k, v) {
    saved = v;
  },
};
let c = await import(resolve("dist/core.js"));

const { state, receive, nowDate, datePlus, slotFree, memory, isCurrent, followupQueue } = c;
const mk = (name = "Teste") => {
  const l = {
    name,
    id: crypto.randomUUID(),
    channel: "whatsapp",
    stage: "Novo contato",
    intent: "Indefinido",
    ai: true,
    messages: [],
    followups: [],
  };
  state.leads.push(l);
  return l;
};
const l = mk();
receive(l, "Quero comprar uma casa em Itapoá, com três quartos, até 600 mil. Vou financiar.");
assert.equal(l.budget, 600000);
assert.equal(l.beds, 3);
assert.equal(l.city, "Itapoá");
assert.equal(l.memory.payment, "Financiamento");
assert.equal(l.memory.presented.length, 2);
receive(l, "Para morar", "instagram");
assert(!l.messages.at(-1).text.includes("quartos"));
assert.deepEqual(l.channels, ["whatsapp", "instagram"]);
console.log("Preferências preservadas entre canais");
receive(l, "Visita sábado de manhã", "instagram");
const { date, time } = memory(l).slots[0];
assert.equal(new Date(date + "T12:00").getDay(), 6);
assert(time < "12:00");
state.appointments.push({ id: "occupied", date, time, duration: 60, status: "Confirmada" });
const n = state.appointments.length;
receive(l, "1", "instagram");
assert.equal(state.appointments.length, n);
assert(l.messages.at(-1).text.includes("disponível"));
console.log("Conflito entre a oferta e a escolha bloqueado");
receive(l, "2", "instagram");
assert.equal(state.appointments.length, n + 1);
assert.equal(l.stage, "Visita agendada");
console.log("Escolha livre agendada");
state.appointments.push({ id: "late", date, time: "23:45", duration: 60 });
assert(!slotFree(datePlus(date, 1), "00:15"));
assert(slotFree(datePlus(date, 1), "00:45"));
assert(slotFree(datePlus(date, 1), "00:15", 60, "late"));
console.log("Virada de dia protegida");
receive(l, "Não quero receber mais mensagens");
assert(!followupQueue().some((r) => r.l === l));
assert(!l.ai);
console.log("Recusa interrompe retornos");
const p = {
  ...state.properties[0],
  id: "teste",
  sourceId: state.sources[0].id,
  checkedAt: datePlus(nowDate(), -8),
  demo: false,
};
assert(!isCurrent(p));
assert(isCurrent({ ...p, code: "112" })); // catálogo próprio não vence sozinho
assert(!isCurrent({ ...p, code: "112", status: "Reservado" }));
p.checkedAt = nowDate();
assert(isCurrent(p));
console.log("Validade de anúncios checada");
let x = mk();
receive(x, "Quero comprar uma casa em Itapoá com até 3 quartos");
assert(!x.budget);
receive(x, "Quero falar com o corretor");
assert(x.handoff);
console.log("Quartos distintos de preço e repasse ao corretor");
let y = mk();
receive(y, "Tenho um terreno em Campo Grande para vender");
assert.equal(y.intent, "Vender");
assert.equal(y.memory.type, "Terreno");
assert(y.messages.at(-1).text.includes("bairro"));
console.log("Captação solicita apenas os dados faltantes");
let z = mk();
receive(z, "Quero alugar apartamento em Itapoá até R$ 2.800");
assert.equal(z.memory.propertyId, "p3");
console.log("Locação encontra apartamento no preço");

const w = mk("Teste de entrada");
receive(w, "Quero comprar casa em Itapoá até 600 mil, com 100 mil de entrada, para morar.");
assert.equal(w.budget, 600000);
assert.equal(w.memory.entry, 100000);
receive(w, "Pode ser sábado de manhã?");
assert(w.memory.slots.length);
assert(w.memory.slots.every((s) => s.time < "12:00" && new Date(s.date + "T12:00").getDay() === 6));
console.log("Orçamento e entrada separados, pedido de horário com contexto");
let handoff = mk();
receive(
  handoff,
  "Queria saber o valor deste anúncio",
  "instagram",
  "https://www.instagram.com/p/exemplo/",
);
assert(handoff.handoff);
assert(!handoff.ai);
assert(!handoff.messages.at(-1).text.includes("R$"));
console.log("Anúncio ausente exige conferência humana");
let privacy = mk();
privacy.ai = false;
receive(privacy, "Quero alugar apartamento em Itapoá até R$ 2.800");
assert.equal(privacy.messages.length, 1);
assert.equal(privacy.budget, 2800);
assert.equal(c.safeURL("javascript:alert(1)"), "");
assert(!c.esc("<script>alert(1)</script>").includes("<"));
console.log("Controle humano, URLs e texto tratados");
const overnight = new URL(c.googleLink({ date: "2026-12-31", time: "23:30", duration: 60 }));
assert.equal(overnight.searchParams.get("dates"), "20261231T233000/20270101T003000");
assert.equal(overnight.searchParams.get("ctz"), state.calendarSettings.zone);
assert(!String(overnight).includes(l.name));
console.log("Cópia do Google Agenda com fuso e virada de ano");
const savedCount = state.leads.length;
const reloaded = await import(resolve("dist/core.js") + "?reload");
assert.equal(reloaded.state.leads.length, savedCount);
assert.equal(reloaded.lead(w.id).memory.entry, 100000);
console.log("Reabertura mantém os registros e a memória mais recente");

// Frases reais que antes eram mal interpretadas
const says = (text) => {
  const l = mk();
  receive(l, text);
  return l;
};
assert(!says("67993131112").budget);
assert(!says("Quero temporada até 15 de janeiro").budget);
assert.equal(says("Quero comprar casa até 350").budget, 350000);
const income = says("Quero comprar casa, minha renda é 5 mil");
assert(!income.budget && !income.memory.purpose);
assert(!says("Quero comprar um apartamento bonito").city);
assert.equal(says("Quero comprar casa em Bonito").city, "Bonito");
assert.equal(says("Quero comprar para alugar depois").intent, "Comprar");
assert.equal(says("Quero comprar casa, não quero financiar").memory.payment, "À vista");
assert.notEqual(says("Não tenho interesse em casa, só apartamento").consent, "Não deseja");
assert.equal(says("Não tenho interesse").consent, "Não deseja");
assert(says("Quero visitar depois de amanhã").memory.slots.every((s) => s.date === datePlus(nowDate(), 2)));
console.log("Telefone, renda, datas e negações não viram dados errados");
const back = says("Não quero receber mais mensagens");
receive(back, "Mudei de ideia, quero comprar uma casa");
assert(c.isPending(back));
assert.equal(back.messages.at(-1).from, "client");
console.log("Quem pediu para sair e voltou aparece como pendente, sem resposta automática");
assert.equal(c.waLink("(67) 99313-1112", "Oi"), "https://wa.me/5567993131112?text=Oi");
assert.equal(c.waLink("123"), "");
assert.equal(c.waLink("+1 555-187-8777"), "https://wa.me/15551878777");
{
  // Dias bloqueados: ninguém marca e o robô de demonstração não oferece horário
  const { blockedDay, findSlots, datePlus, nowDate, state: s } = await import("../dist/core.js");
  const d1 = datePlus(nowDate(), 1), d3 = datePlus(nowDate(), 3);
  s.calendarSettings.blocked = [{ from: d1, to: d3, note: "Viagem" }];
  assert.equal(blockedDay(datePlus(nowDate(), 2))?.note, "Viagem");
  assert.equal(blockedDay(datePlus(nowDate(), 4)), undefined);
  assert(findSlots("").every((x) => x.date > d3));
  s.calendarSettings.blocked = [];
  console.log("Dias bloqueados ficam fora dos horários oferecidos");
}
