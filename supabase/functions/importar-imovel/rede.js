// Acesso à internet com limites: só https, só endereços públicos, tamanho e tempo máximos.
export class ErroImportacao extends Error {
  constructor(codigo, mensagem) {
    super(mensagem);
    this.codigo = codigo;
  }
}
// Identifica-se com clareza; quem não quiser ser lido pode recusar.
const AGENTE = "CotidianaCRM/1.0 (+https://rodrigoamaral-imoveis.netlify.app; importacao pedida pelo corretor)";

const privado = (ip) =>
  /^(0|10|127)\.|^169\.254\.|^192\.168\.|^192\.0\.0\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^198\.1[89]\.|^(22[4-9]|2[3-5]\d)\./.test(ip) ||
  /^(::1?$|f[cd]|fe[89ab]|ff|::ffff:)/i.test(ip);

export function validarEndereco(endereco) {
  let u;
  try {
    u = new URL(String(endereco ?? "").trim());
  } catch {
    throw new ErroImportacao("link", "Cole o link completo do anúncio, começando com https://");
  }
  if (u.protocol === "http:") u.protocol = "https:";
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (
    u.protocol !== "https:" || u.port || u.username || u.password ||
    !/^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/.test(host) || // sem IP direto e sem nome de rede interna
    /(^|\.)(localhost|local|internal|lan|home|arpa|test|invalid)$/.test(host)
  ) throw new ErroImportacao("link", "Esse link não pode ser aberto. Use o endereço público do anúncio.");
  if (/(^|\.)(instagram\.com|facebook\.com|fb\.watch|threads\.(net|com))$/.test(host)) {
    throw new ErroImportacao("rede_social", "Instagram e Facebook não permitem leitura automática. Cole a legenda e escolha as fotos.");
  }
  return u;
}
async function conferirDestino(host) {
  if (typeof Deno === "undefined" || !Deno.resolveDns) return;
  for (const tipo of ["A", "AAAA"]) {
    let ips = [];
    try {
      ips = await Deno.resolveDns(host, tipo);
    } catch {
      continue; // sem registro desse tipo
    }
    if (ips.some(privado)) throw new ErroImportacao("link", "Esse link não pode ser aberto.");
  }
}
export async function abrir(inicio, aceita, buscar = fetch) {
  let u = inicio;
  for (let salto = 0; salto < 5; salto++) {
    await conferirDestino(u.hostname);
    let r;
    try {
      r = await buscar(u.href, {
        redirect: "manual",
        signal: AbortSignal.timeout(20000),
        headers: { "User-Agent": AGENTE, Accept: aceita, "Accept-Language": "pt-BR,pt;q=0.9" },
      });
    } catch {
      throw new ErroImportacao("fora", "O site não respondeu. Tente de novo em alguns minutos.");
    }
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      await r.body?.cancel();
      u = validarEndereco(new URL(r.headers.get("location"), u).href); // cada redirecionamento é conferido
      continue;
    }
    if ([401, 403, 429, 451, 503].includes(r.status)) {
      await r.body?.cancel();
      throw new ErroImportacao("bloqueado", "Esse site não permite leitura automática. Cole o texto do anúncio e escolha as fotos.");
    }
    if (r.status === 404 || r.status === 410) {
      await r.body?.cancel();
      throw new ErroImportacao("sumiu", "Esse anúncio não existe mais.");
    }
    if (!r.ok) {
      await r.body?.cancel();
      throw new ErroImportacao("fora", "O site está com problema agora. Tente mais tarde.");
    }
    return { resposta: r, final: u };
  }
  throw new ErroImportacao("link", "Esse link redireciona demais.");
}
export async function lerCorpo(resposta, limite) {
  const partes = [];
  let total = 0;
  for await (const parte of resposta.body ?? []) {
    total += parte.length;
    if (total > limite) throw new ErroImportacao("grande", "Arquivo grande demais.");
    partes.push(parte);
  }
  const tudo = new Uint8Array(total);
  let em = 0;
  for (const parte of partes) {
    tudo.set(parte, em);
    em += parte.length;
  }
  return tudo;
}
// Pelo conteúdo, não pelo que o site diz que é
export function tipoDaImagem(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const texto = (i, n) => String.fromCharCode(...b.slice(i, i + n));
  if (texto(0, 4) === "RIFF" && texto(8, 4) === "WEBP") return "image/webp";
  return "";
}
