// Destaques da home escolhidos pela I.A. do CRM (sessão Laupp_Core · 20/12/2026 · v1).
// Lê GET /p/api/site/laupp/destaques do Worker do CRM. Qualquer falha, resposta vazia ou fonte "manual" = null:
// o site segue com a regra de hoje (destaques(portal, 12)). Nunca lança e nunca espera mais que o limite de tempo.
import type { ImovelCard } from './modelo';

export const URL_DESTAQUES_IA = 'https://crm.laupp.com.br/p/api/site/laupp/destaques';
const TEMPO_LIMITE_MS = 1500;

export interface ItemDestaqueIa { codigo: number; posicao: number; capaUrl: string | null }
export interface DestaquesIa { fonte: 'ia' | 'regra'; itens: ItemDestaqueIa[] }

/** Valida o JSON do CRM. Fonte manual, lista vazia ou formato estranho = null. */
export function lerDestaquesIa(j: unknown): DestaquesIa | null {
  if (!j || typeof j !== 'object') return null;
  const o = j as { fonte?: unknown; itens?: unknown };
  if ((o.fonte !== 'ia' && o.fonte !== 'regra') || !Array.isArray(o.itens)) return null;
  const itens: ItemDestaqueIa[] = [];
  for (const x of o.itens) {
    const r = x as { codigo?: unknown; posicao?: unknown; capaUrl?: unknown };
    const codigo = Number(r?.codigo);
    const posicao = Number(r?.posicao);
    if (!Number.isInteger(codigo) || codigo <= 0 || !Number.isFinite(posicao)) continue;
    const capaUrl = typeof r.capaUrl === 'string' && r.capaUrl.startsWith('https://') ? r.capaUrl : null;
    itens.push({ codigo, posicao, capaUrl });
  }
  return itens.length > 0 ? { fonte: o.fonte, itens: itens.sort((a, b) => a.posicao - b.posicao) } : null;
}

export async function buscarDestaquesIa(buscar: typeof fetch = fetch): Promise<DestaquesIa | null> {
  try {
    const r = await buscar(URL_DESTAQUES_IA, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
    if (!r.ok) return null;
    return lerDestaquesIa(await r.json());
  } catch {
    return null;
  }
}

/**
 * Combina a escolha da I.A. com a lista do portal pelo código. Só entra imóvel que existe na lista, não é na planta
 * e tem foto. A capa escolhida vira a foto do cartão só quando está entre as fotos do imóvel. Sem nenhum imóvel válido = null.
 */
export function aplicarDestaquesIa(escolha: DestaquesIa | null, imoveis: ImovelCard[], quantos = 12): ImovelCard[] | null {
  if (!escolha) return null;
  const porCodigo = new Map(imoveis.map((i) => [i.codigo, i]));
  const vistos = new Set<number>();
  const saida: ImovelCard[] = [];
  for (const it of escolha.itens) {
    const im = porCodigo.get(it.codigo);
    if (!im || im.naPlanta || vistos.has(im.codigo)) continue;
    const fotos = im.fotos ?? [];
    const capa = it.capaUrl && (fotos.includes(it.capaUrl) || im.foto === it.capaUrl) ? it.capaUrl : null;
    const card = capa ? { ...im, foto: capa, fotos: [capa, ...fotos.filter((f) => f !== capa)] } : im;
    if (!card.foto && !(card.fotos && card.fotos.length)) continue;
    vistos.add(im.codigo);
    saida.push(card);
    if (saida.length >= quantos) break;
  }
  return saida.length > 0 ? saida : null;
}
