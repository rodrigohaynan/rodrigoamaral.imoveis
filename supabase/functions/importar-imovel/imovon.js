// IMOVON (sistema da própria Cotidiana): consulta o anúncio publicado na API pública,
// a mesma que a página do anúncio usa no navegador do visitante.
import { cleanDescription, extrairTexto } from "./extrair.js";
import { abrir, ErroImportacao, lerCorpo } from "./rede.js";

const SITE = "https://imovon.com.br";
export const ehImovon = (u) => /^(www\.)?imovon\.com\.br$/.test(u.hostname);

const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const hifens = (h) => h.padStart(32, "0").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
// O fim do endereço traz o código do anúncio: UUID inteiro ou compactado em 22 letras
export function codigoDoAnuncio(caminho) {
  const fim = decodeURIComponent(caminho).replace(/\/+$/, "").split("/").at(-1) ?? "";
  const uuid = fim.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
  if (uuid) return uuid[0].toLowerCase();
  const curto = fim.match(/(?:^|-)([A-D][A-Za-z0-9_-]{21})$/)?.[1] ?? fim.slice(-22);
  if (!/^[A-D][A-Za-z0-9_-]{21}$/.test(curto)) return "";
  let n = 0n;
  for (const c of curto) n = n * 64n + BigInt(ALFABETO.indexOf(c));
  return hifens(n.toString(16));
}
const texto = async (url, buscar) =>
  new TextDecoder().decode(await lerCorpo((await abrir(new URL(url), "*/*", buscar)).resposta, 8_000_000));

// Endereço e chave pública do banco, como publicados no próprio site
async function acesso(buscar) {
  const pagina = await texto(SITE + "/", buscar);
  const arquivos = [...pagina.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => SITE + m[1]);
  for (const arquivo of arquivos.slice(0, 8)) {
    const js = await texto(arquivo, buscar);
    const base = js.match(/https:\/\/[a-z0-9]{15,30}\.supabase\.co/)?.[0];
    const chave = js.match(/sb_publishable_[\w-]{20,}/)?.[0] ??
      (js.match(/eyJ[\w-]{10,}\.eyJ[\w-]{20,}\.[\w-]{20,}/g) ?? []).find((c) => {
        try {
          return JSON.parse(atob(c.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "anon";
        } catch {
          return false;
        }
      });
    if (base && chave) return { base, chave };
  }
  throw new ErroImportacao("fora", "O IMOVON não respondeu como esperado. Tente mais tarde.");
}
const CAMPOS = "title,price,purpose,description,condominium_fee,property_tax," +
  "property:properties(property_type,property_subtype,city,state,neighborhood,bedrooms,suites,bathrooms," +
  "parking_spaces,total_area,built_area,furnished,financing,exchange_accepted)," +
  "photos:property_photos(storage_path,sort_order,is_cover)";

export function fichaDoImovon(a, base) {
  const p = [a.property].flat()[0] ?? {};
  const sub = String(p.property_subtype ?? "");
  const tipo = /sobrado/i.test(sub)
    ? "Sobrado"
    : /kitnet|studio|loft/i.test(sub)
    ? "Kitnet"
    : { Casa: "Casa", Apartamento: "Apartamento", Terreno: "Terreno", Comercial: "Comercial", Rural: "Rural" }[p.property_type] ?? "Casa";
  const intent = /alugue/.test(a.purpose) ? "Locação anual" : /temporada|diaria/.test(a.purpose) ? "Temporada" : "Comprar";
  // Há anúncios com a suíte fora da conta de quartos: confere com o título e a descrição
  const citados = extrairTexto(`${a.title}\n${a.description ?? ""}`).beds;
  const quartos = Number(p.bedrooms) || 0;
  const reais = (v) => `R$ ${Math.round(Number(v)).toLocaleString("pt-BR")}`;
  const extras = [
    p.suites && `${p.suites} ${p.suites === 1 ? "suíte" : "suítes"}`,
    p.parking_spaces && `${p.parking_spaces} ${p.parking_spaces === 1 ? "vaga" : "vagas"}`,
    p.built_area && p.total_area && Number(p.built_area) !== Number(p.total_area) &&
    `Área total ${Number(p.total_area).toLocaleString("pt-BR")} m²`,
    p.furnished === true && "Mobiliado",
    p.financing === true && "Aceita financiamento",
    p.exchange_accepted === true && "Aceita permuta",
    a.purpose === "leilao" && "Leilão: o preço é o lance inicial",
  ].filter(Boolean).join(" · ");
  const taxas = [
    Number(a.condominium_fee) > 0 && `Condomínio: ${reais(a.condominium_fee)}`,
    Number(a.property_tax) > 0 && `IPTU: ${reais(a.property_tax)}`,
  ].filter(Boolean).join(" · ");
  return {
    ficha: {
      title: String(a.title ?? "").slice(0, 120),
      type: tipo,
      intent,
      price: Math.round(Number(a.price) || 0),
      city: p.city ?? "",
      neighborhood: p.neighborhood ?? "",
      beds: citados && citados === quartos + (Number(p.suites) || 0) ? citados : quartos,
      baths: Number(p.bathrooms) || 0,
      area: Math.round(Number(p.built_area) || Number(p.total_area) || 0),
      notes: [cleanDescription(a.description), extras, taxas].filter(Boolean).join("\n\n"),
    },
    fotos: [...(a.photos ?? [])]
      .sort((x, y) => Number(!!y.is_cover) - Number(!!x.is_cover) || (x.sort_order ?? 0) - (y.sort_order ?? 0))
      .map((f) => `${base}/storage/v1/object/public/property-photos/${f.storage_path.split("/").map(encodeURIComponent).join("/")}`),
  };
}
export async function lerImovon(alvo, buscar = fetch) {
  const id = codigoDoAnuncio(alvo.pathname);
  if (!id) throw new ErroImportacao("link", "Abra o anúncio no IMOVON e copie o link dele.");
  const { base, chave } = await acesso(buscar);
  const r = await buscar(
    `${base}/rest/v1/property_listings?select=${encodeURIComponent(CAMPOS)}&id=eq.${id}&status=eq.publicado&limit=1`,
    {
      headers: { apikey: chave, ...(chave.startsWith("eyJ") ? { Authorization: `Bearer ${chave}` } : {}) },
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!r.ok) throw new ErroImportacao("fora", "O IMOVON não respondeu. Tente mais tarde.");
  const [anuncio] = await r.json();
  if (!anuncio) throw new ErroImportacao("sumiu", "Esse anúncio não está publicado no IMOVON.");
  return fichaDoImovon(anuncio, base);
}
