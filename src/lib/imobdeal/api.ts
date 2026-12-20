// Cliente da API pública do ImobDeal — roda SÓ no servidor (Cloudflare), nunca no navegador.
// Regras do suporte (docs/GUIA_API_IMOBDEAL_SUPORTE_2026-11-06.md), aplicadas aqui.
// IDADE MÁXIMA PONTA A PONTA (auditoria de 06/11): o suporte pede lista 120 s e detalhe 300 s NO TOTAL.
//   Conta: idade do dado na página = idade do dado no servidor + até 60 s do HTML guardado na borda
//   (fonte única: scripts/borda_cache.js, TTL_HTML_S de 60 s); o navegador recebe max-age=0 (não soma nada).
//   → dado da lista: no máximo 120 − 60 = 60 s; dado do detalhe: no máximo 300 − 60 = 240 s.
//   Todas as camadas (memória do isolate e Cache API da borda) usam o MESMO carimbo de quando o dado saiu do
//   ImobDeal (`obtidoEm`): copiar de uma camada para outra NÃO renova a validade. Sem cf.cacheTtl na subrequisição
//   (era uma 3ª camada que somava idade).
//  - uma leitura do /portal alimenta o site inteiro (o resultado fica em memória e é reaproveitado);
//  - Onda 1 (27/11): em PRODUÇÃO uma só chamada; falhou → última cópia boa ou erro amigável (503 → reserva do Worker).
//    Em teste/prévia/dev continua a 2ª tentativa sem cache (cache: 'no-store'). Disjuntor: 2 falhas seguidas = 2 min sem chamar;
//  - 404/403 do detalhe = imóvel indisponível, sem nova tentativa;
//  - sem polling, sem lote: só busca quando um visitante abre uma página e o cache expirou.
import { config } from '../config';
import { TTL_HTML_S as TTL_HTML_BORDA_S } from '../../../scripts/borda_cache.js';
import { criarDisjuntor } from './disjuntor';
import { atualizadoDoBruto, copiaBoaServivel, detalheEstaVelho, type OrigemDado } from '../frescor';

/** Limites do suporte (idade máxima na tela). */
export const LIMITE_LISTA_S = 120;
export const LIMITE_DETALHE_S = 300;
/** Tempo que o HTML pronto fica na borda: FONTE ÚNICA em scripts/borda_cache.js (Onda 1, 2.3). */
export const TTL_HTML_S: number = TTL_HTML_BORDA_S;
export const TTL_LISTA_S = LIMITE_LISTA_S - TTL_HTML_S; // 60 s
export const TTL_DETALHE_S = LIMITE_DETALHE_S - TTL_HTML_S; // 240 s
const TEMPO_LIMITE_MS = 8000;

export class ErroApi extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ErroApi';
  }
}

export type RespostaDetalhe =
  | { ok: true; dados: unknown; origem?: OrigemDado; obtidoEm?: number }
  | { ok: false; indisponivel: true; status: number };

/** Frescor do detalhe (rev15): `atualizadoNaLista` = updatedAt do imóvel na lista do portal. Sem opções = comportamento antigo. */
export interface OpcoesFrescor {
  atualizadoNaLista?: string;
}

/** Depois de uma rebusca forçada, não força de novo o mesmo endereço por este tempo (evita martelar o ImobDeal). */
const INTERVALO_REBUSCA_FORCADA_MS = 60_000;

interface Entrada {
  /** Quando o dado saiu do ImobDeal (ms). A validade é sempre obtidoEm + ttl. */
  obtidoEm: number;
  dados: unknown;
}

// Cache em memória do isolate (camada 1) + última cópia boa (usada só se a API falhar duas vezes).
const memoria = new Map<string, Entrada>();
const copiaBoa = new Map<string, unknown>();
const copiaBoaEm = new Map<string, number>();
const ultimaRebuscaForcada = new Map<string, number>();
const emAndamento = new Map<string, Promise<unknown>>();
const LIMITE_ITENS_MEMORIA = 300;

function guardar(chave: string, dados: unknown, obtidoEm: number): void {
  if (memoria.size >= LIMITE_ITENS_MEMORIA) {
    const maisAntiga = memoria.keys().next().value;
    if (maisAntiga) memoria.delete(maisAntiga);
  }
  memoria.set(chave, { obtidoEm, dados });
  copiaBoa.set(chave, dados);
  copiaBoaEm.set(chave, obtidoEm);
}

// Relógio injetável (só o teste troca) e disjuntor do portal (Onda 1, A3.4): 2 falhas seguidas → 2 min sem chamar o portal.
let relogio: () => number = () => Date.now();
const agora = (): number => relogio();
let disjuntor = criarDisjuntor({ agora });
/** Ganchos de teste (tests/onda1_estabilidade.test.mjs). Não usar no site. */
export const _teste = {
  relogio(fn: () => number): void {
    relogio = fn;
  },
  reiniciar(): void {
    memoria.clear();
    copiaBoa.clear();
    copiaBoaEm.clear();
    ultimaRebuscaForcada.clear();
    emAndamento.clear();
    disjuntor = criarDisjuntor({ agora });
  },
};
/** Onda 1 (A3.3): na borda de produção, UMA tentativa por chamada; a 2ª (sem cache) só em teste/prévia/dev. */
const segundaTentativa = (): boolean => config().ambiente !== 'producao';

const valido = (obtidoEm: number, ttlS: number): boolean => agora() - obtidoEm < ttlS * 1000;

async function buscar(url: string, comCache: boolean): Promise<Response> {
  const cfg = config();
  const init: RequestInit = {
    headers: { 'x-tenant': cfg.tenant, accept: 'application/json' },
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  };
  // Sem cache da subrequisição: a validade é controlada só por `obtidoEm` (memória + Cache API).
  // A nova tentativa (comCache = false) pede explicitamente sem cache a qualquer intermediário.
  if (!comCache) init.cache = 'no-store';
  return fetch(url, init);
}

/** Busca JSON com a política do suporte. `aceitarIndisponivel` = 404/403 viram resposta (detalhe). */
async function obterJson(caminho: string, ttlS: number, aceitarIndisponivel: boolean, frescor?: OpcoesFrescor): Promise<RespostaDetalhe> {
  const url = `${config().apiBase}${caminho}`;
  // rev15: se a lista do portal diz que o imóvel mudou depois do dado em mãos, ignora memória e borda (no máximo 1x por minuto).
  const lista = frescor?.atualizadoNaLista;
  const podeForcar = agora() - (ultimaRebuscaForcada.get(url) ?? 0) >= INTERVALO_REBUSCA_FORCADA_MS;
  const velho = (dados: unknown): boolean => podeForcar && detalheEstaVelho(lista, atualizadoDoBruto(dados));
  let forcou = false;
  const naMemoria = memoria.get(url);
  if (naMemoria && valido(naMemoria.obtidoEm, ttlS)) {
    if (!velho(naMemoria.dados)) return { ok: true, dados: naMemoria.dados, origem: 'memoria', obtidoEm: naMemoria.obtidoEm };
    forcou = true;
  }

  // Camada 2: Cache API da borda (compartilhada entre isolates do mesmo data center), com o MESMO carimbo.
  const daBorda = forcou ? undefined : await lerBorda(url, ttlS);
  if (daBorda) {
    if (!velho(daBorda.dados)) {
      guardar(url, daBorda.dados, daBorda.obtidoEm);
      return { ok: true, dados: daBorda.dados, origem: 'borda', obtidoEm: daBorda.obtidoEm };
    }
    forcou = true;
  }
  if (forcou) ultimaRebuscaForcada.set(url, agora());

  const tentar = async (comCache: boolean): Promise<RespostaDetalhe> => {
    const r = await buscar(url, comCache);
    if (aceitarIndisponivel && (r.status === 404 || r.status === 403)) return { ok: false, indisponivel: true, status: r.status };
    if (!r.ok) throw new ErroApi(`ImobDeal respondeu ${r.status}`, r.status);
    const texto = await r.text();
    const dados: unknown = JSON.parse(texto);
    const obtidoEm = agora();
    guardar(url, dados, obtidoEm);
    await gravarBorda(url, texto, ttlS, obtidoEm);
    await gravarCopiaBoa(url, texto);
    return { ok: true, dados, origem: 'api', obtidoEm };
  };

  // Uma chamada ao portal, com o disjuntor: sucesso fecha, falha conta (2 seguidas abrem).
  const chamar = async (comCache: boolean): Promise<RespostaDetalhe> => {
    try {
      const r = await tentar(comCache);
      disjuntor.sucesso(); // 404/403 do detalhe também é o portal respondendo
      return r;
    } catch (e) {
      disjuntor.falha();
      throw e;
    }
  };

  let erro: unknown = new ErroApi('Portal em pausa (disjuntor aberto)', 503);
  if (disjuntor.podeChamar()) {
    try {
      return await chamar(true);
    } catch (primeiro) {
      erro = primeiro;
      // 2ª tentativa (sem cache) só fora da produção e se o disjuntor não abriu. Nunca em loop.
      if (segundaTentativa() && disjuntor.podeChamar()) {
        try {
          return await chamar(false);
        } catch (segundo) {
          erro = segundo;
        }
      }
    }
  }
  // Falhou (ou disjuntor aberto): última cópia boa (memória do isolate, senão a da borda, até 7 dias).
  const emMemoria = copiaBoa.get(url);
  const copia = emMemoria !== undefined ? { dados: emMemoria, obtidoEm: copiaBoaEm.get(url) } : await lerCopiaBoaComIdade(url);
  if (copia !== undefined) {
    // rev15: só no detalhe com data da lista conhecida, a cópia precisa estar atualizada (ou ser recente). Lista e demais: como antes.
    const exigeFrescor = lista !== undefined;
    const serve = !exigeFrescor || copiaBoaServivel({ atualizadoNaLista: lista, atualizadoNaCopia: atualizadoDoBruto(copia.dados), obtidoEm: copia.obtidoEm, agora: agora() });
    const idadeS = copia.obtidoEm === undefined ? null : Math.round((agora() - copia.obtidoEm) / 1000);
    console.warn(JSON.stringify({ evento: 'laupp_copia_boa', caminho, servida: serve, idadeS, motivo: erro instanceof Error ? erro.message : String(erro) }));
    if (serve) return { ok: true, dados: copia.dados, origem: 'copia-boa', obtidoEm: copia.obtidoEm };
  }
  const msg = erro instanceof Error ? erro.message : String(erro);
  throw new ErroApi(`Falha ao ler ${caminho}: ${msg}`, erro instanceof ErroApi ? erro.status : undefined);
}

// ---------------------------------------------------------------- Cache API (borda). Falha silenciosa: só é otimização.
function cacheBorda(): Cache | undefined {
  const c = (globalThis as { caches?: CacheStorage & { default?: Cache } }).caches;
  return c?.default;
}
const chaveBorda = (url: string): Request => new Request(`${url}${url.includes('?') ? '&' : '?'}__laupp_cache=1`);

async function lerBorda(url: string, ttlS: number): Promise<{ dados: unknown; obtidoEm: number } | undefined> {
  try {
    const r = await cacheBorda()?.match(chaveBorda(url));
    if (!r) return undefined;
    const obtidoEm = Number(r.headers.get('X-Laupp-Obtido-Em'));
    if (!Number.isFinite(obtidoEm) || !valido(obtidoEm, ttlS)) return undefined; // velho demais: busca de novo
    return { dados: (await r.json()) as unknown, obtidoEm };
  } catch {
    return undefined;
  }
}

async function gravarBorda(url: string, texto: string, ttlS: number, obtidoEm: number): Promise<void> {
  try {
    const h = { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttlS}`, 'X-Laupp-Obtido-Em': String(obtidoEm) };
    await cacheBorda()?.put(chaveBorda(url), new Response(texto, { headers: h }));
  } catch {
    /* sem Cache API (ex.: dev): segue só com a memória */
  }
}

// Última cópia boa na borda (Cache API, chave própria, 7 dias). NUNCA é servida enquanto a API responde:
// só entra depois da tentativa com cache e da nova tentativa sem cache falharem (guia do suporte, item 6).
const COPIA_BOA_S = 7 * 24 * 3600;
const chaveCopia = (url: string): Request => new Request(`${url}${url.includes('?') ? '&' : '?'}__laupp_copia_boa=1`);

async function gravarCopiaBoa(url: string, texto: string): Promise<void> {
  try {
    await cacheBorda()?.put(chaveCopia(url), new Response(texto, { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${COPIA_BOA_S}`, 'X-Laupp-Obtido-Em': String(agora()) } }));
  } catch {
    /* sem Cache API */
  }
}

async function lerCopiaBoaComIdade(url: string): Promise<{ dados: unknown; obtidoEm: number | undefined } | undefined> {
  try {
    const r = await cacheBorda()?.match(chaveCopia(url));
    if (!r) return undefined;
    const obtidoEm = Number(r.headers.get('X-Laupp-Obtido-Em'));
    return { dados: (await r.json()) as unknown, obtidoEm: Number.isFinite(obtidoEm) ? obtidoEm : undefined };
  } catch {
    return undefined;
  }
}

async function lerCopiaBoa(url: string): Promise<unknown> {
  return (await lerCopiaBoaComIdade(url))?.dados;
}

/** Junta pedidos simultâneos do mesmo endereço numa só chamada (evita rajada no ImobDeal). */
function umaPorVez<T>(chave: string, fn: () => Promise<T>): Promise<T> {
  const atual = emAndamento.get(chave) as Promise<T> | undefined;
  if (atual) return atual;
  const p = fn().finally(() => emAndamento.delete(chave));
  emAndamento.set(chave, p);
  return p;
}

// ---------------------------------------------------------------- fonte local (só `astro dev` com IMOBDEAL_FONTE=local)
async function local(nome: 'portal' | 'detalhes'): Promise<unknown> {
  // Em produção este bloco é removido pelo build (import.meta.env.DEV = false) — o teste confere o dist.
  if (import.meta.env.DEV) {
    const mod = nome === 'portal' ? await import('../../../dev-data/portal.json') : await import('../../../dev-data/detalhes.json');
    return mod.default;
  }
  throw new ErroApi('Fonte local só existe em desenvolvimento');
}

export async function lerPortalBruto(): Promise<{ dados: unknown; origem: string }> {
  if (config().fonteLocal) return { dados: await local('portal'), origem: 'local' };
  const r = await umaPorVez('portal', () => obterJson('/portal', TTL_LISTA_S, false));
  if (!r.ok) throw new ErroApi('Lista indisponível');
  return { dados: r.dados, origem: 'api' };
}

/** {id} = buildings[i].id (não o código). Chamado só na página do imóvel. */
export async function lerDetalheBruto(id: string, frescor?: OpcoesFrescor): Promise<RespostaDetalhe> {
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return { ok: false, indisponivel: true, status: 404 };
  if (config().fonteLocal) {
    const todos = (await local('detalhes')) as Record<string, unknown>;
    return todos[id] ? { ok: true, dados: todos[id] } : { ok: false, indisponivel: true, status: 404 };
  }
  return umaPorVez(`det:${id}`, () => obterJson(`/portal/building/${encodeURIComponent(id)}`, TTL_DETALHE_S, true, frescor));
}

/**
 * Detalhe SÓ do cache (memória do isolate, depois a última cópia boa da borda, até 7 dias). NUNCA chama a API.
 * Usado pelo sitemap (todas as fotos e lastmod real, B7/B10) sem fazer N+1 no ImobDeal: imóvel que ninguém abriu
 * nos últimos 7 dias entra só com a capa e a data de cadastro.
 */
export async function lerDetalheSoCache(id: string): Promise<unknown> {
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || config().fonteLocal) return undefined;
  const url = `${config().apiBase}/portal/building/${encodeURIComponent(id)}`;
  return memoria.get(url)?.dados ?? copiaBoa.get(url) ?? (await lerCopiaBoa(url));
}
