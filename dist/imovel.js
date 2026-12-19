// Galeria e compartilhar da página pública do imóvel (netlify/lib/pagina.js)
const raiz = document.documentElement;
const fotos = document.getElementById("fotos");
const suave = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
const seta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
const novo = (tag, props = {}, html = "") => Object.assign(document.createElement(tag), props, html ? { innerHTML: html } : {});

// Foto em pé aparece inteira, sem cortar
const enquadrar = (img) => img.classList.toggle("alta", img.naturalHeight > img.naturalWidth);
const irPara = (trilho, n, modo = suave) => trilho.scrollTo({ left: n * trilho.clientWidth, behavior: modo });
const posicao = (trilho) => Math.round(trilho.scrollLeft / trilho.clientWidth);

if (fotos) {
  const links = [...fotos.children],
    total = links.length;
  links.forEach((a) => {
    const img = a.firstElementChild;
    img.complete ? enquadrar(img) : img.addEventListener("load", () => enquadrar(img));
  });
  let mudou = () => {};
  if (total > 1) {
    raiz.classList.add("com-js");
    const ant = novo("button", { className: "seta ant", type: "button", ariaLabel: "Foto anterior" }, seta),
      prox = novo("button", { className: "seta prox", type: "button", ariaLabel: "Próxima foto" }, seta);
    ant.onclick = () => irPara(fotos, posicao(fotos) - 1);
    prox.onclick = () => irPara(fotos, posicao(fotos) + 1);
    fotos.parentElement.append(ant, prox);
    const minis = novo("div", { className: "minis" });
    links.forEach((a, n) => {
      const b = novo("button", { type: "button", ariaLabel: `Ver foto ${n + 1}` });
      b.append(novo("img", { loading: "lazy", alt: "", src: a.href }));
      b.onclick = () => irPara(fotos, n);
      minis.append(b);
    });
    fotos.parentElement.after(minis);
    mudou = () => {
      const n = Math.min(total - 1, Math.max(0, posicao(fotos)));
      document.getElementById("atual").textContent = n + 1;
      ant.disabled = n === 0;
      prox.disabled = n === total - 1;
      [...minis.children].forEach((b, x) => b.setAttribute("aria-current", x === n));
      const b = minis.children[n];
      if (minis.clientHeight) minis.scrollTo({ top: b.offsetTop - minis.offsetTop - minis.clientHeight / 2 + 51, behavior: suave });
    };
    fotos.addEventListener("scrollend", mudou);
    let espera;
    fotos.addEventListener("scroll", () => (clearTimeout(espera), (espera = setTimeout(mudou, 90))), { passive: true });
    mudou();
  }

  // Tela cheia: toque na foto. O botão voltar do celular fecha em vez de sair da página.
  const tela = novo("dialog", { ariaLabel: "Fotos em tela cheia" }),
    trilho = novo("div", { className: "fotos", tabIndex: 0 }),
    fechar = novo("button", { className: "fechar", type: "button", textContent: "Fechar" });
  links.forEach((a, n) => {
    const d = novo("div");
    d.append(novo("img", { loading: "lazy", alt: `Foto ${n + 1} de ${total}`, src: a.href }));
    trilho.append(d);
  });
  tela.append(fechar, trilho);
  document.body.append(tela);
  links.forEach(
    (a, n) =>
      (a.onclick = (e) => {
        if (!tela.showModal) return;
        e.preventDefault();
        tela.showModal();
        irPara(trilho, (vista = n), "instant");
        trilho.focus();
        history.pushState({ foto: 1 }, "");
      }),
  );
  // A posição some quando a tela fecha: guarda a última foto vista
  let vista = 0;
  trilho.addEventListener("scroll", () => trilho.clientWidth && (vista = posicao(trilho)), { passive: true });
  fechar.onclick = () => tela.close();
  tela.addEventListener("close", () => {
    irPara(fotos, vista, "instant");
    mudou();
    if (history.state?.foto) history.back();
  });
  addEventListener("popstate", () => tela.open && tela.close());
  addEventListener("keydown", (e) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!passo || !tela.open) return;
    e.preventDefault();
    irPara(trilho, posicao(trilho) + passo);
  });
}

const enviar = document.getElementById("enviar");
if (enviar && (navigator.share || navigator.clipboard))
  enviar.onclick = async (e) => {
    e.preventDefault();
    const { link, titulo } = enviar.dataset;
    if (navigator.share) return navigator.share({ title: titulo, url: link }).catch(() => {});
    const rotulo = enviar.querySelector("span");
    await navigator.clipboard.writeText(link).then(
      () => (rotulo.textContent = "Link copiado"),
      () => location.assign(enviar.href),
    );
    setTimeout(() => (rotulo.textContent = "Compartilhar"), 2500);
  };
