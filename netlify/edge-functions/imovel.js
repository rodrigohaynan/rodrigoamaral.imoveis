// Página pública do imóvel: /imovel/<código>. É o link que o robô e o CRM mandam ao cliente.
// dist/config.js é gravado no build (scripts/config.mjs) com a chave pública do Supabase.
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../../dist/config.js";
import { EMPRESA, paginaDoImovel, semImovel } from "../lib/pagina.js";

const CABECALHOS = {
  "Content-Type": "text/html; charset=utf-8",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'none'; img-src 'self' https:; style-src 'unsafe-inline'; font-src 'self'; script-src 'self'; frame-src https://www.google.com https://maps.google.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
const pagina = (html, status, cache) =>
  new Response(html, { status, headers: { ...CABECALHOS, "Cache-Control": cache } });

export default async (req) => {
  const url = new URL(req.url);
  let codigo = "";
  try {
    codigo = decodeURIComponent(url.pathname.split("/")[2] || "").trim();
  } catch {}
  if (!codigo || codigo.length > 20) return pagina(semImovel(), 404, "no-store");
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/imovel_publico`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
        ...(SUPABASE_ANON_KEY.startsWith("eyJ") ? { Authorization: `Bearer ${SUPABASE_ANON_KEY}` } : {}),
      },
      body: JSON.stringify({ p_empresa: EMPRESA, p_codigo: codigo }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`banco ${r.status}`);
    const imovel = await r.json();
    return imovel
      ? pagina(paginaDoImovel(imovel, url.origin), 200, "public, max-age=60")
      : pagina(semImovel(codigo), 404, "no-store");
  } catch (e) {
    console.error("imovel", e);
    return pagina(semImovel(codigo, true), 503, "no-store");
  }
};
