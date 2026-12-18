// =====================================================================
// Importa um anúncio de imóvel para o CRM.
// POST { acao: "ler",  empresa_id, url }  -> características e endereços das fotos
// POST { acao: "foto", empresa_id, url }  -> copia uma foto para o Storage da empresa
//
// Usa a permissão de quem está logado (sem service role): as regras do banco valem aqui.
// Lê só o que a página mostra a qualquer visitante. Se o site recusar, não insiste.
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";
import { extrairPagina } from "./extrair.js";
import { abrir, ErroImportacao, lerCorpo, tipoDaImagem, validarEndereco } from "./rede.js";
import { ehImovon, lerImovon } from "./imovon.js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ erro: "metodo", mensagem: "Método não permitido" }, 405);

  const autorizacao = req.headers.get("Authorization") ?? "";
  const jwt = autorizacao.replace(/^Bearer\s+/i, "");
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: autorizacao } },
  });
  const { data: sessao } = await db.auth.getUser(jwt);
  if (!sessao?.user) return json({ erro: "login", mensagem: "Entre de novo no CRM." }, 401);

  const { acao, url, empresa_id } = await req.json().catch(() => ({}));
  const { data: membro } = await db.from("membros").select("papel")
    .eq("empresa_id", empresa_id ?? "").eq("user_id", sessao.user.id).maybeSingle();
  if (!membro) return json({ erro: "acesso", mensagem: "Sem acesso a esta empresa." }, 403);

  try {
    if (acao === "ler") {
      const alvo = validarEndereco(url);
      if (ehImovon(alvo)) return json(await lerImovon(alvo));
      const { resposta, final } = await abrir(alvo, "text/html,application/xhtml+xml");
      const tipo = resposta.headers.get("content-type") ?? "";
      if (!/html/i.test(tipo)) throw new ErroImportacao("formato", "Esse link não abre uma página de anúncio.");
      const bytes = await lerCorpo(resposta, 6_000_000);
      const codificacao = /charset=["']?([\w-]+)/i.exec(tipo)?.[1] ??
        /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder("latin1").decode(bytes.slice(0, 2048)))?.[1] ?? "utf-8";
      let html: string;
      try {
        html = new TextDecoder(codificacao).decode(bytes);
      } catch {
        html = new TextDecoder().decode(bytes);
      }
      const { ficha, fotos } = extrairPagina(html, final.href);
      if (!ficha.price && !ficha.beds && !ficha.area && fotos.length < 2) {
        throw new ErroImportacao("vazio", "Não encontrei os dados do imóvel nessa página. Confira se o link abre o anúncio.");
      }
      return json({ ficha, fotos });
    }

    if (acao === "foto") {
      const { resposta } = await abrir(validarEndereco(url), "image/jpeg,image/png,image/webp");
      const bytes = await lerCorpo(resposta, 5_242_880);
      const tipo = tipoDaImagem(bytes);
      if (!tipo) throw new ErroImportacao("foto", "Arquivo não é JPG, PNG ou WebP.");
      const caminho = `${empresa_id}/${crypto.randomUUID()}.${tipo.split("/")[1].replace("jpeg", "jpg")}`;
      const { error } = await db.storage.from("imoveis").upload(caminho, bytes, { contentType: tipo });
      if (error) throw new ErroImportacao("foto", "Não consegui guardar a foto.");
      return json({ url: db.storage.from("imoveis").getPublicUrl(caminho).data.publicUrl });
    }
    return json({ erro: "acao", mensagem: "Ação desconhecida" }, 400);
  } catch (e) {
    if (e instanceof ErroImportacao) return json({ erro: e.codigo, mensagem: e.message }, 422);
    console.error("importar-imovel", e);
    return json({ erro: "interno", mensagem: "Não consegui ler esse link agora. Tente de novo." }, 500);
  }
});
