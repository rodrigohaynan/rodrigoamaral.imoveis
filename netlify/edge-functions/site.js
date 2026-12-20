// Parte pública do site. "/" é o catálogo; "/imovel/<código>" é a página que o robô e
// o CRM mandam ao cliente. O CRM com login fica em /painel (dist/index.html).
// dist/config.js é gravado no build (scripts/config.mjs) com a chave pública do Supabase.
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../../dist/config.js";
import { EMPRESA, paginaDoCatalogo, paginaDoImovel, semImovel } from "../lib/pagina.js";

const CABECALHOS = {
  "Content-Type": "text/html; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'none'; img-src 'self' https:; style-src 'unsafe-inline'; font-src 'self'; script-src 'self'; frame-src https://www.google.com https://maps.google.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};

async function banco(funcao, corpo) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${funcao}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      "Content-Type": "application/json",
      ...(SUPABASE_ANON_KEY.startsWith("eyJ") ? { Authorization: `Bearer ${SUPABASE_ANON_KEY}` } : {}),
    },
    body: JSON.stringify({ p_empresa: EMPRESA, ...corpo }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw Object.assign(new Error(`banco ${r.status}`), { status: r.status });
  return r.json();
}

export default async (req, contexto) => {
  const url = new URL(req.url);
  // O Google mostra só o endereço próprio, para não repetir o site em .netlify.app
  const buscavel = !/(^|\.)netlify\.app$/.test(url.hostname);
  const pagina = (html, status, cache) =>
    new Response(html, {
      status,
      headers: { ...CABECALHOS, "Cache-Control": cache, "X-Robots-Tag": buscavel && status === 200 ? "all" : "noindex, nofollow" },
    });

  if (url.pathname === "/") {
    // Avisos antigos do celular abriam o CRM na página inicial
    if (url.searchParams.has("cliente")) return Response.redirect(new URL("/painel" + url.search, url), 302);
    try {
      return pagina(paginaDoCatalogo(await banco("catalogo_publico"), url.origin), 200, "public, max-age=60");
    } catch (e) {
      if (e.status === 404) return contexto.next(); // a função ainda não foi criada no banco: segue o CRM
      console.error("catalogo", e);
      return pagina(paginaDoCatalogo(null, url.origin), 503, "no-store");
    }
  }

  let codigo = "";
  try {
    codigo = decodeURIComponent(url.pathname.split("/")[2] || "").trim();
  } catch {}
  const [imovel, catalogo] = await Promise.all([
    codigo && codigo.length <= 20 ? banco("imovel_publico", { p_codigo: codigo }).catch((e) => e) : null,
    banco("catalogo_publico").catch(() => null),
  ]);
  if (imovel instanceof Error) {
    console.error("imovel", imovel);
    return pagina(semImovel({ codigo, catalogo, falha: true }), 503, "no-store");
  }
  return imovel
    ? pagina(paginaDoImovel(imovel, url.origin, catalogo), 200, "public, max-age=60")
    : pagina(semImovel({ codigo: codigo.slice(0, 20), catalogo }), 404, "no-store");
};
