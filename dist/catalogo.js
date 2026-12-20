// Busca do catálogo público (netlify/lib/pagina.js). Filtra os cartões que já estão na página.
// O CRM instalado no celular ainda pode abrir na página inicial: leva para o painel.
if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) location.replace("/painel");

const $ = (id) => document.getElementById(id);
const grade = $("grade"),
  texto = $("texto");
if (grade && texto) {
  document.documentElement.classList.add("com-busca");
  const cartoes = [...grade.children];
  const semAcento = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const modo = () => document.querySelector('[name="modo"]:checked')?.value || "";
  const url = new URL(location.href);

  const filtrar = () => {
    const palavras = semAcento(texto.value).split(/\s+/).filter(Boolean),
      quartos = +$("quartos").value,
      ordem = $("ordem").value;
    const vistos = cartoes.filter(
      ({ dataset: d }) => (!modo() || d.modo === modo()) && +d.quartos >= quartos && palavras.every((p) => d.busca.includes(p)),
    );
    cartoes.forEach((c) => (c.hidden = !vistos.includes(c)));
    // Sem preço vai para o fim, nas duas ordens
    const peso = (c) => +c.dataset.valor || (ordem === "menor" ? Infinity : 0);
    const lista = ordem ? [...cartoes].sort((a, b) => (ordem === "menor" ? peso(a) - peso(b) : peso(b) - peso(a)) || 0) : cartoes;
    grade.append(...lista);
    $("nada").hidden = vistos.length > 0;
    $("contagem").textContent =
      vistos.length === 1 ? "1 imóvel disponível" : vistos.length ? `${vistos.length} imóveis disponíveis` : "Nenhum imóvel encontrado";
    // A busca fica no endereço: voltar da página do imóvel mantém os filtros
    for (const [k, v] of [["modo", modo()], ["busca", texto.value.trim()], ["quartos", quartos || ""], ["ordem", ordem]])
      v ? url.searchParams.set(k, v) : url.searchParams.delete(k);
    history.replaceState(null, "", url);
  };

  const p = url.searchParams;
  const marcado = [...document.querySelectorAll('[name="modo"]')].find((r) => r.value === p.get("modo"));
  if (marcado) marcado.checked = true;
  texto.value = p.get("busca") || "";
  for (const id of ["quartos", "ordem"]) if ([...$(id).options].some((o) => o.value === p.get(id))) $(id).value = p.get(id);
  document.querySelector(".busca").addEventListener("input", filtrar);
  if ([...p].length) filtrar();
}
