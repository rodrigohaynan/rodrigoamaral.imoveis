// Artes de anúncio dos imóveis (feed, story e status), desenhadas no próprio navegador.
import { money, propertyLink } from "./core.js";

export const CORRETOR = {
  nome: "Rodrigo Amaral",
  creci: "CRECI-MS 6256",
  fone: "(67) 99313-1112",
};
export const FORMATOS = {
  feed: { w: 1080, h: 1350, topo: 56, base: 56, nome: "Feed" },
  story: { w: 1080, h: 1920, topo: 210, base: 250, nome: "Story e Status" },
};
const COR = {
  marinho: "#061424",
  marinho2: "#0d2238",
  lima: "#c1e654",
  branco: "#ffffff",
  claro: "#c9d3df",
  apagado: "#8c9bb0",
};
const FONTE = "Inter, system-ui, sans-serif";
// Ícones no padrão Lucide (24×24), desenhados com Path2D
const ICONES = {
  quartos: ["M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8", "M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4", "M12 4v6", "M2 18h20"],
  banheiros: [
    "M10 4 8 6",
    "M17 19v2",
    "M2 12h20",
    "M7 19v2",
    "M9 5 7.6 3.7A2.4 2.4 0 0 0 4 5v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5",
  ],
  area: ["M3 3h7v2H5v5H3z", "M21 3v7h-2V5h-5V3z", "M3 21v-7h2v5h5v2z", "M21 21h-7v-2h5v-5h2z"],
  local: ["M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0", "M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"],
  zap: ["M20.5 11.8a8.4 8.4 0 0 1-12.4 7.4L3 21l1.6-5.1a8.4 8.4 0 1 1 15.9-4.1Z", "M8 8c0 4 3 7 7 7l1-2-3-1-1 1-2-2 1-1-1-3z"],
};

const fonte = (peso, tam) => `${peso} ${tam}px ${FONTE}`;
const preco = (v) => money(v).replace(/,00$/, "");
const sufixo = (p) => (p.intent === "Temporada" ? "/diária" : p.intent === "Locação anual" ? "/mês" : "");
export const chamadaPadrao = (p) =>
  `${p.intent === "Comprar" ? "À venda" : p.intent === "Temporada" ? "Temporada" : "Para alugar"}${p.type ? " · " + p.type : ""}`;
const plural = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
export const fatosDo = (p) =>
  [
    p.beds > 0 && ["quartos", plural(+p.beds, "quarto", "quartos")],
    p.baths > 0 && ["banheiros", plural(+p.baths, "banheiro", "banheiros")],
    p.area > 0 && ["area", `${Number(p.area).toLocaleString("pt-BR")} m²`],
  ].filter(Boolean);
const lugarDo = (p) => [p.neighborhood, p.city].filter(Boolean).join(", ");

const imagens = new Map();
/** Carrega a foto sem "sujar" o canvas; null quando o site da foto não permite. */
export function carregar(src) {
  if (!imagens.has(src))
    imagens.set(
      src,
      new Promise((ok) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.decoding = "async";
        img.onload = () => ok(img);
        img.onerror = () => ok(null);
        img.src = src;
      }),
    );
  return imagens.get(src);
}
export async function prepararFontes() {
  try {
    await Promise.all(["800 100px", "700 50px", "600 34px", "500 30px"].map((f) => document.fonts.load(`${f} Inter`)));
  } catch {
    // sem a Inter, usa a fonte do sistema
  }
}

function arredondado(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
/** Desenha a foto cobrindo a área (corta o que sobra), com cantos opcionais. */
function cobrir(ctx, img, x, y, w, h, r = 0) {
  const s = Math.max(w / img.width, h / img.height),
    iw = img.width * s,
    ih = img.height * s;
  ctx.save();
  // Recorta sempre: sem isso a foto passa da área e aparece embaixo do texto
  arredondado(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  ctx.restore();
}
/** Foto inteira centralizada sobre a mesma foto desfocada (para fotos deitadas em telas em pé). */
function conter(ctx, img, w, h) {
  const temFiltro = "filter" in ctx;
  ctx.save();
  ctx.filter = "blur(36px) brightness(.55)";
  cobrir(ctx, img, -60, -60, w + 120, h + 120);
  ctx.restore();
  if (!temFiltro) {
    ctx.fillStyle = "rgba(6,20,36,.55)";
    ctx.fillRect(0, 0, w, h);
  }
  const s = Math.min(w / img.width, h / img.height),
    iw = img.width * s,
    ih = img.height * s;
  ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
}
function linhas(ctx, texto, largura, max) {
  const palavras = String(texto || "").split(/\s+/).filter(Boolean),
    out = [];
  let atual = "";
  for (const p of palavras) {
    const teste = atual ? atual + " " + p : p;
    if (ctx.measureText(teste).width <= largura || !atual) atual = teste;
    else {
      out.push(atual);
      atual = p;
    }
  }
  if (atual) out.push(atual);
  if (out.length > max) {
    out.length = max;
    let ult = out[max - 1];
    while (ult && ctx.measureText(ult + "…").width > largura) ult = ult.replace(/\s*\S+$/, "");
    out[max - 1] = (ult || out[max - 1]) + "…";
  }
  return out;
}
function icone(ctx, nome, x, y, tam, cor, traco = 2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(tam / 24, tam / 24);
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;
  ctx.lineWidth = traco;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const d of ICONES[nome]) nome === "area" ? ctx.fill(new Path2D(d)) : ctx.stroke(new Path2D(d));
  ctx.restore();
}
/** Etiqueta arredondada; devolve a largura. */
function etiqueta(ctx, texto, x, y, { tam = 34, fundo = COR.lima, cor = COR.marinho, borda = "", h = tam * 1.9 } = {}) {
  ctx.font = fonte(700, tam);
  const w = ctx.measureText(texto).width + tam * 1.3;
  arredondado(ctx, x, y, w, h, h / 2);
  if (fundo) {
    ctx.fillStyle = fundo;
    ctx.fill();
  }
  if (borda) {
    ctx.strokeStyle = borda;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = cor;
  ctx.textBaseline = "middle";
  ctx.fillText(texto, x + tam * 0.65, y + h / 2 + 1);
  ctx.textBaseline = "alphabetic";
  return w;
}

/** Monta as linhas de informação; cada uma sabe a própria altura e como se desenhar. */
function blocos(ctx, p, o, largura) {
  const out = [];
  if (o.destaque)
    out.push({ h: 76, gap: 26, d: (y, x) => etiqueta(ctx, o.destaque, x, y, { tam: 30, fundo: "", cor: COR.lima, borda: COR.lima, h: 64 }) });
  if (o.mostrarPreco && p.price > 0) {
    out.push({
      h: 104,
      gap: 18,
      d: (y, x) => {
        ctx.font = fonte(800, 104);
        ctx.letterSpacing = "-3px";
        ctx.fillStyle = COR.lima;
        const v = preco(p.price);
        ctx.fillText(v, x, y + 92);
        const w = ctx.measureText(v).width;
        ctx.letterSpacing = "0px";
        if (sufixo(p)) {
          ctx.font = fonte(600, 44);
          ctx.fillText(sufixo(p), x + w + 8, y + 92);
        }
      },
    });
  } else if (o.mostrarPreco)
    out.push({ h: 70, gap: 18, d: (y, x) => ((ctx.font = fonte(800, 62)), (ctx.fillStyle = COR.lima), ctx.fillText("Valor sob consulta", x, y + 58)) });
  if (o.titulo) {
    ctx.font = fonte(700, 52);
    const ls = linhas(ctx, o.titulo, largura, 2);
    out.push({
      h: ls.length * 64,
      gap: 18,
      d: (y, x) => {
        ctx.font = fonte(700, 52);
        ctx.letterSpacing = "-1px";
        ctx.fillStyle = COR.branco;
        ls.forEach((l, i) => ctx.fillText(l, x, y + 50 + i * 64));
        ctx.letterSpacing = "0px";
      },
    });
  }
  if (lugarDo(p)) {
    ctx.font = fonte(500, 36);
    const [l] = linhas(ctx, lugarDo(p), largura - 52, 1);
    out.push({
      h: 46,
      gap: 30,
      d: (y, x) => {
        icone(ctx, "local", x, y + 4, 38, COR.lima);
        ctx.font = fonte(500, 36);
        ctx.fillStyle = COR.claro;
        ctx.fillText(l, x + 52, y + 36);
      },
    });
  }
  const fatos = fatosDo(p);
  if (fatos.length)
    out.push({
      h: 84,
      gap: 0,
      d: (y, x) => {
        // Três "fichas" iguais lado a lado
        const n = fatos.length,
          g = 14,
          w = (largura - g * (n - 1)) / n;
        fatos.forEach(([ic, t], i) => {
          const bx = x + i * (w + g);
          arredondado(ctx, bx, y, w, 84, 18);
          ctx.fillStyle = "rgba(255,255,255,.08)";
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,.16)";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.font = fonte(600, 32);
          const tw = ctx.measureText(t).width,
            total = 40 + 12 + tw,
            sx = bx + Math.max(16, (w - total) / 2);
          icone(ctx, ic, sx, y + 22, 40, COR.lima);
          ctx.fillStyle = COR.branco;
          ctx.fillText(t, sx + 52, y + 54, w - 76);
        });
      },
    });
  return out;
}
const alturaDe = (bs) => bs.reduce((s, b, i) => s + b.h + (i < bs.length - 1 ? b.gap : 0), 0);
function desenharBlocos(bs, x, y) {
  for (const b of bs) {
    b.d(y, x);
    y += b.h + b.gap;
  }
  return y;
}

/** Rodapé: símbolo, nome, CRECI e WhatsApp. Altura 90. */
function rodape(ctx, simbolo, x, y, largura) {
  if (simbolo) ctx.drawImage(simbolo, x, y + 6, 100, 77);
  const tx = x + (simbolo ? 118 : 0);
  ctx.font = fonte(700, 36);
  ctx.fillStyle = COR.branco;
  ctx.fillText("Rodrigo ", tx, y + 42);
  ctx.fillStyle = COR.lima;
  ctx.fillText("Amaral", tx + ctx.measureText("Rodrigo ").width, y + 42);
  ctx.font = fonte(500, 26);
  ctx.fillStyle = COR.apagado;
  ctx.fillText(`Corretor de imóveis · ${CORRETOR.creci}`, tx, y + 80);
  ctx.font = fonte(700, 34);
  const fw = ctx.measureText(CORRETOR.fone).width,
    fx = x + largura - fw;
  ctx.fillStyle = COR.branco;
  ctx.fillText(CORRETOR.fone, fx, y + 58);
  icone(ctx, "zap", fx - 54, y + 25, 42, COR.lima, 2.2);
}
function topo(ctx, p, o, x, y) {
  const w = etiqueta(ctx, o.chamada, x, y, { tam: 34 });
  if (p.code) etiqueta(ctx, `Cód. ${p.code}`, x + w + 14, y, { tam: 30, fundo: "rgba(6,20,36,.72)", cor: COR.branco, h: 64.6 });
}

/** Arte principal do anúncio. */
export async function capa(canvas, p, o) {
  const F = FORMATOS[o.formato],
    { w: W, h: H } = F,
    m = 64,
    largura = W - m * 2;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const fotos = (await Promise.all(o.fotos.slice(0, 3).map(carregar))).filter(Boolean),
    simbolo = await carregar("/assets/simbolo.webp");
  if (!fotos.length) throw new Error("Não foi possível abrir as fotos deste imóvel.");
  ctx.fillStyle = COR.marinho;
  ctx.fillRect(0, 0, W, H);
  const bs = blocos(ctx, p, o, largura),
    altura = alturaDe(bs),
    rodapeY = H - F.base - 90;
  if (o.modelo === "foto") {
    // A foto ocupa toda a parte de cima, sem nada por cima dela;
    // só a borda de baixo se funde ao painel azul das informações.
    const inicio = rodapeY - 56 - altura - 48,
      fimFoto = inicio + 90;
    cobrir(ctx, fotos[0], 0, 0, W, fimFoto);
    const g = ctx.createLinearGradient(0, inicio - 110, 0, fimFoto);
    g.addColorStop(0, "rgba(6,20,36,0)");
    g.addColorStop(1, "rgba(6,20,36,1)");
    ctx.fillStyle = g;
    ctx.fillRect(0, inicio - 110, W, fimFoto - inicio + 110);
    // véu no topo para as etiquetas
    const t = ctx.createLinearGradient(0, 0, 0, F.topo + 200);
    t.addColorStop(0, "rgba(6,20,36,.45)");
    t.addColorStop(1, "rgba(6,20,36,0)");
    ctx.fillStyle = t;
    ctx.fillRect(0, 0, W, F.topo + 200);
    topo(ctx, p, o, m, F.topo);
    desenharBlocos(bs, m, rodapeY - 56 - altura);
  } else {
    // Moldura e mosaico: fotos em cima, informações no fundo azul
    const fy = F.topo === 56 ? 48 : F.topo - 20,
      fh = rodapeY - 56 - altura - 56 - fy,
      fx = 40,
      fw = W - 80;
    if (o.modelo === "mosaico" && fotos.length >= 3) {
      const g = 12,
        lw = Math.round((fw - g) * 0.64),
        rw = fw - g - lw,
        rh = (fh - g) / 2;
      cobrir(ctx, fotos[0], fx, fy, lw, fh, 28);
      cobrir(ctx, fotos[1], fx + lw + g, fy, rw, rh, 28);
      cobrir(ctx, fotos[2], fx + lw + g, fy + rh + g, rw, rh, 28);
    } else cobrir(ctx, fotos[0], fx, fy, fw, fh, 28);
    topo(ctx, p, o, fx + 24, fy + 24);
    desenharBlocos(bs, m, fy + fh + 56);
  }
  ctx.fillStyle = "rgba(255,255,255,.16)";
  ctx.fillRect(m, rodapeY - 30, largura, 2);
  rodape(ctx, simbolo, m, rodapeY, largura);
}

/** Fotos seguintes do carrossel ou da sequência de stories. */
export async function fotoExtra(canvas, p, o, src, n, total) {
  const { w: W, h: H, topo: T, base: B } = FORMATOS[o.formato];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d"),
    img = await carregar(src),
    simbolo = await carregar("/assets/simbolo.webp");
  if (!img) return false;
  if (o.formato === "story") conter(ctx, img, W, H);
  else cobrir(ctx, img, 0, 0, W, H);
  const g = ctx.createLinearGradient(0, H - B - 260, 0, H);
  g.addColorStop(0, "rgba(6,20,36,0)");
  g.addColorStop(1, "rgba(6,20,36,.92)");
  ctx.fillStyle = g;
  ctx.fillRect(0, H - B - 260, W, B + 260);
  if (simbolo) ctx.drawImage(simbolo, 56, H - B - 100, 84, 65);
  ctx.font = fonte(700, 34);
  ctx.fillStyle = COR.branco;
  const linha = [p.code && `Cód. ${p.code}`, p.neighborhood].filter(Boolean).join(" · ") || CORRETOR.nome;
  ctx.fillText(linha, 156, H - B - 56);
  ctx.font = fonte(500, 26);
  ctx.fillStyle = COR.claro;
  ctx.fillText(`${CORRETOR.nome} · ${CORRETOR.fone}`, 156, H - B - 18);
  etiqueta(ctx, `${n}/${total}`, W - 56 - 110, T, { tam: 30, fundo: "rgba(6,20,36,.72)", cor: COR.branco, h: 60 });
  return true;
}

/** Última arte: convite para visitar. */
export async function convite(canvas, p, o) {
  const { w: W, h: H } = FORMATOS[o.formato];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d"),
    simbolo = await carregar("/assets/simbolo.webp");
  ctx.fillStyle = COR.marinho;
  ctx.fillRect(0, 0, W, H);
  // faixas diagonais discretas, como no símbolo
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = COR.lima;
  for (let i = -2; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 260, H);
    ctx.lineTo(i * 260 + 120, H);
    ctx.lineTo(i * 260 + 120 + H * 0.6, 0);
    ctx.lineTo(i * 260 + H * 0.6, 0);
    ctx.fill();
  }
  ctx.restore();
  const cy = H / 2;
  if (simbolo) ctx.drawImage(simbolo, W / 2 - 130, cy - 420, 260, 200);
  ctx.textAlign = "center";
  ctx.font = fonte(800, 84);
  ctx.letterSpacing = "-2px";
  ctx.fillStyle = COR.branco;
  ctx.fillText("Gostou deste imóvel?", W / 2, cy - 110);
  ctx.letterSpacing = "0px";
  ctx.font = fonte(500, 42);
  ctx.fillStyle = COR.claro;
  ctx.fillText("Chame no WhatsApp e agende sua visita.", W / 2, cy - 30);
  ctx.textAlign = "left";
  ctx.font = fonte(800, 52);
  const tw = ctx.measureText(CORRETOR.fone).width,
    bw = tw + 64 + 120,
    bx = (W - bw) / 2,
    by = cy + 50;
  arredondado(ctx, bx, by, bw, 120, 60);
  ctx.fillStyle = COR.lima;
  ctx.fill();
  icone(ctx, "zap", bx + 54, by + 32, 56, COR.marinho, 2.4);
  ctx.fillStyle = COR.marinho;
  ctx.fillText(CORRETOR.fone, bx + 128, by + 79);
  ctx.textAlign = "center";
  ctx.font = fonte(600, 34);
  ctx.fillStyle = COR.branco;
  if (p.code) ctx.fillText(`Fale o código ${p.code} para ir direto a este imóvel.`, W / 2, by + 220);
  ctx.font = fonte(500, 28);
  ctx.fillStyle = COR.apagado;
  ctx.fillText(`${CORRETOR.nome} · Corretor de imóveis · ${CORRETOR.creci}`, W / 2, H - FORMATOS[o.formato].base - 20);
  ctx.textAlign = "left";
}

/** Legenda pronta para colar no Instagram ou no status. */
export function legenda(p, o) {
  const hashtag = (t) =>
    "#" +
    String(t)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase();
  const tipo = (p.type || "imovel").toLowerCase(),
    acao = p.intent === "Comprar" ? "avenda" : "paraalugar";
  const fatos = fatosDo(p).map(([, t]) => t);
  const link = propertyLink(p);
  const _ = "";
  return [
    `🏡 ${o.titulo || o.chamada}`,
    o.titulo ? `🔑 ${o.chamada}${p.code ? ` · Cód. ${p.code}` : ""}` : null,
    lugarDo(p) ? `📍 ${lugarDo(p)}` : null,
    !o.mostrarPreco ? null : (p.price > 0 ? `💰 ${preco(p.price)}${sufixo(p)}` : "💰 Valor sob consulta"),
    fatos.length ? `✅ ${fatos.join(" · ")}` : null,
    o.destaque ? `⭐ ${o.destaque}` : null,
    _,
    link ? `Fotos e detalhes: ${link}` : null,
    `📲 Chame no WhatsApp: ${CORRETOR.fone}${p.code ? ` e fale o código ${p.code}` : ""}`,
    `${CORRETOR.nome} · Corretor de imóveis · ${CORRETOR.creci}`,
    _,
    [
      p.city ? hashtag("imoveis " + p.city) : "#imoveis",
      p.city && hashtag(p.city),
      hashtag(tipo + acao),
      p.neighborhood && hashtag(p.neighborhood),
      "#corretordeimoveis",
      "#rodrigoamaralimoveis",
    ]
      .filter(Boolean)
      .join(" "),
  ]
    .filter((l) => l !== null)
    .join("\n")
    .trim();
}
