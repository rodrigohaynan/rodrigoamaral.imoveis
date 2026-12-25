// Roda no build do Netlify: grava o endereço e a chave pública do Supabase em dist/config.js.
// Sem as variáveis, o site continua em modo demonstração.
import { copyFileSync, writeFileSync } from "node:fs";

const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
const key = (process.env.SUPABASE_ANON_KEY || "").trim();

if (!!url !== !!key) throw new Error("Defina SUPABASE_URL e SUPABASE_ANON_KEY juntas.");
if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))
  throw new Error("SUPABASE_URL deve ser parecida com https://seu-projeto.supabase.co");

// A chave secreta ignora toda a segurança do banco e nunca pode ir para o navegador.
let role = "";
try {
  role = JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role;
} catch {}
if (key.startsWith("sb_secret_") || role === "service_role")
  throw new Error("SUPABASE_ANON_KEY recebeu a chave SECRETA. Use a chave pública (anon/publishable).");

writeFileSync(
  new URL("../dist/config.js", import.meta.url),
  `export const SUPABASE_URL = ${JSON.stringify(url)};\nexport const SUPABASE_ANON_KEY = ${JSON.stringify(key)};\n`,
);
// O CRM abre em /painel; a página inicial é o catálogo (netlify/edge-functions/site.js)
copyFileSync(new URL("../dist/index.html", import.meta.url), new URL("../dist/painel.html", import.meta.url));
// O app aberto no celular compara este número ao voltar para a tela e se atualiza sozinho
writeFileSync(new URL("../dist/versao.json", import.meta.url), JSON.stringify({ versao: process.env.COMMIT_REF || "" }));
console.log(url ? "CRM em modo real: " + url : "CRM em modo demonstração");
