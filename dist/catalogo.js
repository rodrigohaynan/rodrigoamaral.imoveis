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
      quartos = +(document.querySelector('[name="quartos"]:checked')?.value || 0),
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
    const ativos = (quartos ? 1 : 0) + (ordem ? 1 : 0);
    $("ativos").hidden = !ativos;
    $("ativos").textContent = ativos;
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
  const q = document.querySelector(`[name="quartos"][value="${CSS.escape(p.get("quartos") || "")}"]`);
  if (q) q.checked = true;
  if ([...$("ordem").options].some((o) => o.value === p.get("ordem"))) $("ordem").value = p.get("ordem");
  document.querySelectorAll(".busca").forEach((b) => b.addEventListener("input", filtrar));
  // O painel de filtros fecha ao tocar fora dele ou com Esc
  const mais = document.querySelector(".mais");
  document.addEventListener("click", (e) => mais.open && !mais.contains(e.target) && (mais.open = false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && mais.open && ((mais.open = false), mais.querySelector("summary").focus()));
  // Ao filtrar, a lista volta para o começo, logo abaixo da busca
  document.querySelectorAll('[name="modo"]').forEach((r) =>
    r.addEventListener("change", () => {
      const topo = $("contagem").getBoundingClientRect().top - document.querySelector(".filtros").offsetHeight;
      if (topo < 0) scrollBy({ top: topo, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }),
  );
  if ([...p].length) filtrar();
}
