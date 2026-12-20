// ADAPTADOR ImobDeal → contrato Laupp, por LISTA DE PERMITIDOS (privacidade bloqueante).
// Só os campos lidos aqui saem do servidor. Tudo o que não está escrito abaixo é descartado, em especial:
//   street, streetNumber, zipCode, latitude, longitude, unitLabel, complement, address, addressLink,
//   captorName, captorPhone, captor, responsible, creator, ownerOrigin, externalCode, sharedLink, tags, box...
// Campos nulos vêm OMITIDOS da API (guia, item 1): todo acesso tolera ausência.
import type { Bairro, Corretor, ImovelCard, ImovelDetalhe, Portal, UnidadeEmpreendimento } from '../modelo';
import { paraInteiro, paraNumero, rotuloCategoria, semAcento } from '../formatar';
import { slugBairro } from '../bairros';
import { slugImovel } from '../slug_imovel';
import { ocultoPorCuradoriaMI } from '../mi_curadoria';

type Bruto = Record<string, unknown>;

const obj = (v: unknown): Bruto => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Bruto) : {});
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const txt = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined);
const bool = (v: unknown): boolean => v === true;

/** Só https (bloqueia javascript:, data: etc.). */
export function urlSegura(v: unknown): string | undefined {
  const s = txt(v);
  if (!s) return undefined;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------- limpeza de texto livre
// A descrição às vezes cita a rua ("na Rua Chile"). O site remove menções de logradouro (+ número),
// CEP, unidade ("Apto 308") e "nº 123". Bairro e cidade continuam.
// v5 (06/11): aceita minúscula e plural ("às avenidas Kennedy e Castelo Branco" vazava no 1066).
// 09/11: barras DOBRADAS (string comum): com 'R\.' o ponto virava "qualquer caractere" e "R$ 654" era apagado como se fosse rua.
const TIPOS_LOGRADOURO = '(?:[Rr]uas?|R\\.|[Aa]venidas?|Av\\.?|[Aa]lamedas?|Al\\.|[Tt]ravessas?|Tv\\.|[Ee]stradas?|[Rr]odovias?|[Pp]raças?|Pça\\.?|Viela|Largo|Passagem|Servidão|Via)';
const PALAVRA_MAIUSCULA = "[A-ZÀ-Ý0-9][\\wÀ-ÿ'’.-]*";
const NOME_LOGRADOURO = `${PALAVRA_MAIUSCULA}(?:\\s+(?:(?:d[aeo]s?|e|del|di)\\s+)?${PALAVRA_MAIUSCULA}){0,6}`;
const NUMERO_OPCIONAL = '(?:\\s*,?\\s*(?:n[º°o.]?\\s*)?\\d{1,5}[A-Za-z]?\\b)?';
const PREPOSICAO = '(?:(?:na|no|da|do|à|às|aos|a|em|pela|pelo|perto\\s+da|perto\\s+do|ao\\s+lado\\s+da|esquina\\s+com\\s+a)\\s+)?';
// Preposição de lugar colada no nome da rua ("na Íris, 120"). Sem "a"/"em"/"o": evita casar com nome de prédio.
const PREPOSICAO_FORTE = '(?:na|no|pela|pelo|perto\\s+da|perto\\s+do|ao\\s+lado\\s+da|esquina\\s+com\\s+a)';
const RE_LOGRADOURO = new RegExp(`${PREPOSICAO}\\b${TIPOS_LOGRADOURO}\\s+${NOME_LOGRADOURO}${NUMERO_OPCIONAL}`, 'g');
const RE_CEP = /\b\d{5}-?\d{3}\b/g;
// 20/11/2026 (achado do Engenheiro): contato pessoal digitado na descrição do CRM não pode sair no site público.
// Conservador de propósito: e-mail, CPF/CNPJ formatados e telefone com DDD entre parênteses, +55 ou hífen (preço, área e R.I. não casam).
const RE_EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const RE_CPF_CNPJ = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g;
const RE_TELEFONE = /(?:\+?55\s?)?\(\s?\d{2}\s?\)\s?9?\d{4}[-\s]?\d{4}\b|(?:\+55\s?)?\b\d{2}\s?9\d{4}[-\s]?\d{4}\b|\b9?\d{4}-\d{4}\b/g;
export function tirarContatosPessoais(s: string): string {
  return s.replace(RE_EMAIL, '').replace(RE_CPF_CNPJ, '').replace(RE_TELEFONE, '');
}
// Não inclui "casa"/"sala": "Casa 3 dormitórios" é título legítimo.
const RE_UNIDADE = /\b(?:apto\.?|ap\.|apt\.?|unidade|bloco|torre)\s*(?:n[º°o.]?\s*)?\d{1,4}[A-Za-z]?\b/gi;
const RE_NUMERO = /\b(?:n[º°]|número)\s*\d{1,5}\b/gi;
// 09/11 (regra absoluta do Samuel: o site NUNCA mostra o andar). Tira "8º andar", "no 3° andar", "andar 7", "décimo andar".
const ORDINAIS = '(?:primeiro|segundo|terceiro|quarto|quinto|sexto|s[eé]timo|oitavo|nono|d[eé]cimo(?:\\s+\\w+)?|vig[eé]simo(?:\\s+\\w+)?)';
const RE_ANDAR = new RegExp(
  `(?:\\b(?:n[oa]|do|da|em)\\s+)?(?:\\b\\d{1,3}\\s*[º°ªo]?\\s*(?:andar|pavimento)\\b|\\b(?:andar|pavimento)\\s*(?:n[º°]\\s*)?\\d{1,3}\\b|\\b${ORDINAIS}\\s+(?:andar|pavimento)\\b)`,
  'gi',
);

function letraFlexivel(c: string): string {
  const base = semAcento(c).toLowerCase();
  const mapa: Record<string, string> = { a: '[aáàâãä]', e: '[eéèêë]', i: '[iíìîï]', o: '[oóòôõö]', u: '[uúùûü]', c: '[cç]' };
  if (mapa[base]) return mapa[base];
  return c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Regex que acha o texto ignorando caixa e acento (ex.: "Turiassú" acha "Turiassu"). */
function regexFlexivel(texto: string): RegExp {
  const corpo = [...texto].map((c) => (/\s/.test(c) ? '\\s+' : letraFlexivel(c))).join('');
  return new RegExp(corpo, 'gi');
}

export interface DadosProibidos {
  rua?: string;
  numero?: string;
  cep?: string;
  unidade?: string;
  complemento?: string;
}

function arrumarPontuacao(s: string): string {
  return s
    .replace(/\s+,/g, ',')
    .replace(/,(\s*,)+/g, ',')
    .replace(/,\s*\./g, '.')
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+\./g, '.')
    .replace(/^\s*,\s*/g, '')
    .trim();
}

export function limparTextoLivre(texto: string, proibidos: DadosProibidos = {}): string {
  let s = texto;
  // 1) o logradouro real do imóvel (vindo do detalhe), com preposição e número
  // Só some "Rua Íris" (com o tipo) ou "na Íris, 120" (preposição colada no nome). O nome sozinho NÃO é apagado em
  // qualquer lugar: "Edifício Iris" continua (bug de 06/11: o 1067 aparecia "no Edifício, na Vila Balneária").
  if (proibidos.rua) {
    const semTipo = proibidos.rua.replace(new RegExp(`^${TIPOS_LOGRADOURO}\\s+`, 'i'), '');
    if (semTipo.length >= 3) {
      const nome = regexFlexivel(semTipo).source;
      const fim = '(?![\\wÀ-ÿ])';
      const comTipo = new RegExp(`${PREPOSICAO}\\b${TIPOS_LOGRADOURO}\\s+${nome}${fim}${NUMERO_OPCIONAL}`, 'gi');
      const comPreposicao = new RegExp(`\\b${PREPOSICAO_FORTE}\\s+${nome}${fim}${NUMERO_OPCIONAL}`, 'gi');
      s = s.replace(comTipo, '').replace(comPreposicao, '');
    }
  }
  // 2) qualquer outro logradouro citado ("perto da Avenida X")
  s = s.replace(RE_LOGRADOURO, '');
  // 3) CEP, unidade, complemento e "nº 123"
  s = s.replace(RE_ANDAR, '').replace(RE_CEP, '').replace(RE_UNIDADE, '').replace(RE_NUMERO, '');
  s = tirarContatosPessoais(s);
  for (const alvo of [proibidos.unidade, proibidos.cep]) {
    if (alvo && alvo.length >= 2) s = s.replace(regexFlexivel(alvo), '');
  }
  // O complemento costuma ser o nome do prédio: sai junto com a preposição e o "Edifício/Condomínio" que o anunciam
  // (bug de 26/11: o 2199 aparecia "Apartamento no, no bairro Guilhermina").
  if (proibidos.complemento && proibidos.complemento.length >= 2) {
    const nome = regexFlexivel(proibidos.complemento).source;
    s = s.replace(new RegExp(`(?:\\b(?:n[oa]s?|d[oa]s?|ao|em)\\s+)?(?:(?:edif[ií]cio|ed\\.|condom[ií]nio|residencial|pr[eé]dio)\\s+)?${nome}`, 'gi'), '');
  }
  return s
    .split('\n')
    .map(arrumarPontuacao)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map(consertarFrasesOrfas)
    .join('\n')
    .trim();
}

/** Auditoria 09/11 (item Q): frases sem complemento depois de tirar rua/andar. "Fica e tem 53 m²" -> "Tem 53 m²". */
export function consertarFrasesOrfas(s: string): string {
  const VERBO = '(?:[Ff]ica|[Ll]ocaliza-se|[Ss]itua-se|[Ee]st[aá]\\s+localizad[oa]|[Ee]st[aá]\\s+situad[oa])';
  return s
    .replace(new RegExp(`(^|[.!?]\\s+)${VERBO}\\s*[.!?](?=\\s|$)\\s*`, 'g'), '$1')
    .replace(new RegExp(`(^|[.!?]\\s+)${VERBO}\\s*,?\\s+e\\s+(\\p{L})`, 'gu'), (_m: string, ini: string, l: string) => ini + l.toUpperCase())
    .replace(new RegExp(`\\s${VERBO}\\s*,?\\s+e\\s+`, 'g'), ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

// ---------------------------------------------------------------- corretor
export const CORRETOR_PADRAO: Corretor = { nome: 'Samuel Laupp', creci: '200890' };

export function sanitizarCorretor(v: unknown): Corretor | undefined {
  const r = obj(v);
  const nome = txt(r.name) ?? txt(r.fullName);
  if (!nome) return undefined;
  const zap = (txt(r.whatsappNumber) ?? txt(r.whatsapp) ?? txt(r.phone) ?? '').replace(/\D/g, '');
  return {
    nome: nome.replace(/\s+/g, ' '),
    creci: txt(r.creci),
    foto: urlSegura(r.photoUrl ?? r.photo),
    whatsapp: zap.length >= 10 && zap.length <= 13 ? zap : undefined,
  };
}

// ---------------------------------------------------------------- preço (guia: hidePriceOnSite/priceOnRequest)
function precos(b: Bruto): { preco: number | null; precoAluguel: number | null; sobConsulta: boolean } {
  const sobConsulta = bool(b.hidePriceOnSite) || bool(b.priceOnRequest);
  if (sobConsulta) return { preco: null, precoAluguel: null, sobConsulta: true };
  const preco = paraNumero(b.value) ?? null;
  const precoAluguel = paraNumero(b.rentValue) ?? null;
  const semValor = (bool(b.forSale) && preco === null) || (!bool(b.forSale) && bool(b.forRent) && precoAluguel === null);
  return { preco, precoAluguel, sobConsulta: semValor };
}

/** 10/11/2026: lançamento cadastrado no ImobDeal usa externalCode "LANC-<slug>-<unidade>". Para o site sai SÓ o slug do
 *  empreendimento (agrupa as unidades na página /lancamentos); o número da unidade nunca sai. */
function grupoLancamento(v: unknown): string | undefined {
  const m = /^LANC-([a-z0-9]+(?:-[a-z0-9]+)*)-[^-]+$/i.exec(txt(v) ?? '');
  return m ? m[1].toLowerCase().slice(0, 60) : undefined;
}

/** R.I. do lançamento a partir do texto de situação jurídica, MANTENDO o prefixo da fonte ("R.01/", "R-01/", "01/" ou sem prefixo). */
export function extrairRiLancamento(texto: string | undefined): string | undefined {
  return /((?:R[.\s-]*)?0?1\s*\/\s*)?\d{2,3}\.\d{3}/.exec(texto ?? '')?.[0];
}

// ---------------------------------------------------------------- card (item 1 do guia)
export function sanitizarCard(v: unknown, corretores: Corretor[], corretoresImobiliaria: Corretor[]): ImovelCard | undefined {
  const b = obj(v);
  const id = txt(b.id);
  const codigo = paraInteiro(b.code);
  if (!id || codigo === undefined) return undefined;
  const proibidos: DadosProibidos = { unidade: txt(b.unitLabel), complemento: txt(b.complement) };
  const titulo = limparTextoLivre(txt(b.propertyName) ?? rotuloCategoria(txt(b.category)), proibidos);
  const categoria = txt(b.category) ?? 'OUTRO';
  // Corretor do imóvel = realtors[realtorIndex] (guia, item 2). Sem índice → corretores da imobiliária → Laupp.
  const idx = paraInteiro(b.realtorIndex);
  const corretor = (idx !== undefined ? corretores[idx] : undefined) ?? corretoresImobiliaria[0] ?? CORRETOR_PADRAO;
  return {
    id,
    codigo,
    // Slug pelos campos, sempre terminando no bairro (B4). O título continua livre (vem do ImobDeal).
    slug: slugImovel({
      categoriaRotulo: rotuloCategoria(txt(b.category) ?? 'OUTRO'),
      quartos: paraInteiro(b.bedrooms),
      frenteMar: bool(b.seaFront),
      vistaMar: bool(b.seaView) || bool(b.seaFront),
      mobiliado: bool(b.furnished),
      bairro: txt(b.neighborhood),
    }),
    titulo,
    categoria,
    categoriaRotulo: rotuloCategoria(categoria),
    bairro: txt(b.neighborhood),
    cidade: txt(b.city),
    uf: txt(b.state),
    venda: bool(b.forSale),
    aluguel: bool(b.forRent),
    ...precos(b),
    quartos: paraInteiro(b.bedrooms),
    banheiros: paraInteiro(b.bathrooms),
    suites: paraInteiro(b.suites),
    vagas: paraInteiro(b.parkingSpaces),
    areaPrivativa: paraNumero(b.privateArea),
    status: txt(b.status),
    foto: urlSegura(b.mainPhoto),
    atualizadoEm: txt(b.updatedAt),
    empreendimento: bool(b.isEnterprise),
    naPlanta: bool(b.offPlan),
    grupoLancamento: bool(b.offPlan) ? grupoLancamento(b.externalCode) : undefined,
    mobiliado: bool(b.furnished),
    semiMobiliado: bool(b.semiFurnished),
    decorado: bool(b.decorated),
    vistaMar: bool(b.seaView) || bool(b.seaFront),
    frenteMar: bool(b.seaFront),
    quadraMar: bool(b.seaBlock),
    aceitaPet: bool(b.petFriendly),
    aceitaFinanciamento: bool(b.acceptsFinancing),
    aceitaPermuta: bool(b.acceptsExchange),
    aceitaParcelamento: bool(b.acceptsInstallments),
    criadoEm: txt(b.createdAt),
    corretor,
  };
}

// ---------------------------------------------------------------- listagem completa (/portal)
/** Trava do site (08/11/2026, pedido do Samuel: o ImobDeal é o centro de controle). Mesmo que o ImobDeal publique por
 *  engano, imóvel marcado como Vendido ou Indisponível no CRM não aparece no site (lista, busca, destaques, sitemap).
 *  O ImobDeal manda o status em inglês (amostra: AVAILABLE); aceita também as formas em português. Reservado continua
 *  visível. Status desconhecido ou vazio continua visível, para um valor novo do ImobDeal nunca esvaziar o site. */
const STATUS_FORA_DO_SITE = new Set(['SOLD', 'UNAVAILABLE', 'VENDIDO', 'INDISPONIVEL', 'INDISPONÍVEL']);
export function publicavel(c: Pick<ImovelCard, 'status'>): boolean {
  return !STATUS_FORA_DO_SITE.has((c.status ?? '').trim().toUpperCase());
}

export function sanitizarPortal(v: unknown, origem: string): Portal {
  const p = obj(v);
  const corretores = lista(p.realtors).map(sanitizarCorretor);
  const corretoresImobiliaria = lista(p.ownersInfo)
    .map(sanitizarCorretor)
    .filter((c): c is Corretor => !!c);
  const corretoresIdx = corretores.map((c) => c ?? corretoresImobiliaria[0] ?? CORRETOR_PADRAO);
  const imoveis = lista(p.buildings)
    .filter((b) => !ocultoPorCuradoriaMI(obj(b).externalCode, obj(b).code)) // MI da Market Imóvel fora do site até a curadoria
    .map((b) => sanitizarCard(b, corretoresIdx, corretoresImobiliaria))
    .filter((c): c is ImovelCard => !!c)
    .filter(publicavel);
  const idsValidos = new Set(imoveis.map((i) => i.id));
  // Destaques = buildingsEmphasis (ids). Pode vir como lista de ids ou de objetos com id.
  const destaquesIds = lista(p.buildingsEmphasis)
    .map((d) => (typeof d === 'string' ? d : txt(obj(d).id)))
    .filter((id): id is string => !!id && idsValidos.has(id));
  // Regiões = locations (com buildingsIds) quando existir; senão o fallback agrupa por bairro (ver dados.ts).
  // ATENÇÃO: o formato de `locations` ainda NÃO foi visto com dado real (o Samuel não criou nenhuma localização até
  // 06/11). Por isso aceita os nomes prováveis (buildingsIds, buildingIds, building_ids, buildings com ids ou objetos)
  // e, se nada casar, a lista fica vazia e o site cai no agrupamento por bairro (dados.ts). Conferir na 1ª localização.
  const bairros: Bairro[] = lista(p.locations)
    .map((l) => {
      const o = obj(l);
      const nome = txt(o.name) ?? txt(o.neighborhood) ?? txt(o.title) ?? txt(o.label);
      const brutos = [o.buildingsIds, o.buildingIds, o.building_ids, o.buildings].flatMap(lista);
      const ids = [...new Set(brutos.map((x) => (typeof x === 'string' ? x : txt(obj(x).id))))].filter((x): x is string => !!x && idsValidos.has(x));
      return nome && ids.length ? { nome, slug: slugBairro(nome), ids } : undefined;
    })
    .filter((b): b is Bairro => !!b);
  return { imoveis, destaquesIds, bairros, corretoresDaImobiliaria: corretoresImobiliaria, origem, lidoEm: new Date().toISOString() };
}

// ---------------------------------------------------------------- detalhe (/portal/building/{id}), item 6 do guia
function listaDeUrls(v: unknown): string[] {
  return lista(v)
    .map((x) => (typeof x === 'string' ? urlSegura(x) : urlSegura(obj(x).url ?? obj(x).photo ?? obj(x).src)))
    .filter((u): u is string => !!u);
}

function videoSeguro(v: unknown): string | undefined {
  const u = urlSegura(v);
  if (!u) return undefined;
  const host = new URL(u).hostname.replace(/^www\./, '');
  return ['youtube.com', 'youtu.be', 'm.youtube.com', 'vimeo.com', 'instagram.com', 'tiktok.com'].includes(host) ? u : undefined;
}

function sanitizarUnidade(v: unknown, proibidos: DadosProibidos): UnidadeEmpreendimento | undefined {
  const u = obj(v);
  const nome = txt(u.propertyName);
  const preco = precos(u);
  return {
    codigo: paraInteiro(u.code),
    titulo: nome ? limparTextoLivre(nome, { ...proibidos, unidade: txt(u.unitLabel) }) : undefined,
    quartos: paraInteiro(u.bedrooms),
    areaPrivativa: paraNumero(u.privateArea),
    preco: preco.preco,
    status: txt(u.status),
  };
}

/** Texto curto (subtítulo, construtora) passado pela mesma limpeza da descrição. */
function textoLimpo(v: unknown, proibidos: DadosProibidos): string | undefined {
  const t = txt(v);
  return t ? limparTextoLivre(t, proibidos).slice(0, 200) || undefined : undefined;
}

/** Andar: só número (ou "térreo"/"cobertura"), nunca texto livre que possa trazer a unidade. */
function andarSeguro(v: unknown): string | undefined {
  const t = typeof v === 'number' ? String(v) : txt(v);
  if (!t) return undefined;
  if (/^\d{1,3}$/.test(t)) return t === '0' ? 'térreo' : `${t}º andar`;
  if (/^t[ée]rreo$/i.test(t)) return 'térreo';
  if (/^cobertura$/i.test(t)) return 'cobertura';
  return undefined;
}

/**
 * Junta características repetidas que só diferem em maiúscula, acento ou espaço
 * ("piscina" personalizada × "Piscina" da lista oficial do ImobDeal) e mostra uma só.
 * Prefere o nome que começa com maiúscula (padrão da lista oficial); mantém a ordem da 1ª aparição.
 */
export function caracteristicasUnicas(nomes: string[]): string[] {
  const porChave = new Map<string, string>();
  for (const bruto of nomes) {
    const nome = bruto.replace(/\s+/g, ' ').trim();
    if (!nome) continue;
    const chave = semAcento(nome).toLowerCase();
    const atual = porChave.get(chave);
    const oficial = (s: string) => s.charAt(0) !== s.charAt(0).toLowerCase();
    if (atual === undefined || (!oficial(atual) && oficial(nome))) porChave.set(chave, nome);
  }
  return [...porChave.values()];
}

export function sanitizarDetalhe(v: unknown, card: ImovelCard): ImovelDetalhe {
  const d = obj(v);
  const proibidos: DadosProibidos = {
    rua: txt(d.street),
    numero: txt(d.streetNumber),
    cep: txt(d.zipCode),
    unidade: txt(d.unitLabel),
    complemento: txt(d.complement),
  };
  const descricao = limparTextoLivre(txt(d.description) ?? '', proibidos)
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);
  const principal = urlSegura(d.mainPhoto) ?? card.foto;
  const extras = listaDeUrls(d.additionalPhotos);
  const fotos = [...new Set([principal, ...extras].filter((u): u is string => !!u))];
  const categoriasFotos = lista(d.photoCategories)
    .map((c) => {
      const o = obj(c);
      const nome = txt(o.name) ?? txt(o.title) ?? txt(o.category);
      const fs = listaDeUrls(o.photos ?? o.images);
      return nome && fs.length ? { nome: limparTextoLivre(nome, proibidos), fotos: fs } : undefined;
    })
    .filter((c): c is { nome: string; fotos: string[] } => !!c);
  const caracteristicas = caracteristicasUnicas(
    lista(d.features)
      .map((f) => (typeof f === 'string' ? f : txt(obj(f).name)))
      .filter((f): f is string => !!f)
      .map((f) => limparTextoLivre(f, proibidos))
      .filter(Boolean),
  );
  const corretorDetalhe = sanitizarCorretor(d.realtor);
  const parecidos = lista(d.similarBuildings)
    .map((s) => (typeof s === 'string' ? s : txt(obj(s).id)))
    .filter((s): s is string => !!s && s !== card.id);
  return {
    ...card,
    // O detalhe é a fonte mais nova para preço; respeita hidePriceOnSite também aqui.
    ...precos({ ...d, forSale: d.forSale ?? card.venda, forRent: d.forRent ?? card.aluguel }),
    descricao,
    subtitulo: textoLimpo(d.subtitle, proibidos),
    // 09/11: o andar NUNCA vai para o site (regra absoluta do Samuel); o campo fica vazio de propósito.
    andar: undefined,
    construtora: textoLimpo(d.constructionCompany, proibidos),
    // 10/11/2026: nome do empreendimento e previsão de entrega (AAAA-MM), para a página /lancamentos.
    // Samuel 10/11/2026: endereço de empreendimento em LANÇAMENTO/OBRA pode aparecer (rua e número do prédio; unidade nunca).
    enderecoLancamento: bool(d.offPlan ?? card.naPlanta)
      ? [txt(d.street), txt(d.streetNumber)].filter(Boolean).join(', ') || undefined
      : undefined,
    // O complemento da unidade costuma ser o próprio nome do prédio; aqui o nome PODE sair (a unidade continua proibida).
    // 10/11/2026 (lei): número do R.I. do lançamento, tirado do campo de situação jurídica (legalStatus).
    riLancamento: bool(d.offPlan ?? card.naPlanta)
      ? extrairRiLancamento(txt(d.legalStatus) ?? txt(obj(d.parentBuilding).legalStatus))
      : undefined,
    empreendimentoNome: textoLimpo(obj(d.parentBuilding).propertyName, { ...proibidos, complemento: undefined }),
    entrega: /^\d{4}-\d{2}/.exec(txt(d.deliveryDate) ?? txt(obj(d.parentBuilding).deliveryDate) ?? '')?.[0],
    aceitaFinanciamento: d.acceptsFinancing === undefined ? card.aceitaFinanciamento : bool(d.acceptsFinancing),
    aceitaPermuta: d.acceptsExchange === undefined ? card.aceitaPermuta : bool(d.acceptsExchange),
    aceitaParcelamento: d.acceptsInstallments === undefined ? card.aceitaParcelamento : bool(d.acceptsInstallments),
    fotos,
    categoriasFotos,
    plantas: listaDeUrls(d.floorPlans),
    caracteristicas,
    video: videoSeguro(d.videoUrl),
    iptuMensal: paraNumero(d.iptuMonthly) ?? (paraNumero(d.iptuYearly) !== undefined ? (paraNumero(d.iptuYearly) as number) / 12 : undefined),
    condominio: paraNumero(d.condoFee),
    areaConstruida: paraNumero(d.builtArea),
    areaTerreno: paraNumero(d.landArea),
    areaTotal: paraNumero(d.areaTotal),
    distanciaMar: paraNumero(d.distanceToSea),
    unidades: lista(d.units)
      .map((u) => sanitizarUnidade(u, proibidos))
      .filter((u): u is UnidadeEmpreendimento => !!u),
    parecidos,
    atualizadoEm: txt(d.updatedAt),
    corretor: corretorDetalhe ?? card.corretor,
  };
}
