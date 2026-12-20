// API Vitrine (https://api.laupp.com.br/v1/vitrine): o que a lista do ImobDeal não traz (fotos[], condomínio, IPTU,
// características estruturadas). Só leitura, sem endereço. Roda no servidor, com a mesma política de cache do /portal:
// memória do isolate (TTL curto) → nova tentativa → última cópia boa → RESERVA empacotada no build (vitrine_reserva.json).
// Se tudo falhar, o site segue só com os dados da lista (sem fotos[] etc.), nunca com erro.
import reserva from './vitrine_reserva.json';
import type { ImovelCard } from './modelo';

export const URL_VITRINE = 'https://api.laupp.com.br/v1/vitrine';
const TTL_MS = 90_000;
const TEMPO_LIMITE_MS = 5000;

export interface CaracCatalogo {
  chave: string;
  rotulo: string;
  grupo: 'imovel' | 'lazer' | 'condominio' | 'negocio';
}
interface ItemVitrine {
  codigo: number;
  fotos?: string[];
  condominio?: number | null;
  iptu?: number | null;
  caracteristicas?: string[];
  andar?: string | null;
  distanciaMar?: number | null;
}
interface Vitrine {
  caracteristicas: CaracCatalogo[];
  imoveis: ItemVitrine[];
}

/** Catálogo fixo (do build): usado para validar a URL e rotular, mesmo com a API fora do ar. */
export const CATALOGO_CARACS: CaracCatalogo[] = (reserva as unknown as Vitrine).caracteristicas;

let memoria: { em: number; dados: Vitrine } | undefined;
let emAndamento: Promise<Vitrine> | undefined;

const ehVitrine = (v: unknown): v is Vitrine =>
  !!v && typeof v === 'object' && Array.isArray((v as Vitrine).imoveis) && (v as Vitrine).imoveis.every((i) => typeof i?.codigo === 'number');

async function buscar(): Promise<Vitrine> {
  const r = await fetch(URL_VITRINE, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
  if (!r.ok) throw new Error(`Vitrine respondeu ${r.status}`);
  const j: unknown = await r.json();
  if (!ehVitrine(j)) throw new Error('Vitrine em formato inesperado');
  return j;
}

/** Vitrine com cache. Nunca lança: na falha devolve a última cópia boa ou a reserva do build. */
export async function obterVitrine(): Promise<{ dados: Vitrine; origem: 'api' | 'cache' | 'reserva' }> {
  if (memoria && Date.now() - memoria.em < TTL_MS) return { dados: memoria.dados, origem: 'cache' };
  emAndamento ??= buscar().finally(() => {
    emAndamento = undefined;
  });
  try {
    const dados = await emAndamento;
    memoria = { em: Date.now(), dados };
    return { dados, origem: 'api' };
  } catch {
    if (memoria) return { dados: memoria.dados, origem: 'cache' }; // última cópia boa
    return { dados: reserva as unknown as Vitrine, origem: 'reserva' };
  }
}

/** Acrescenta aos cartões da lista o que só a Vitrine tem. Imóvel que a Vitrine não conhece fica como veio da lista. */
export function enriquecer(imoveis: ImovelCard[], v: Vitrine): ImovelCard[] {
  const porCodigo = new Map(v.imoveis.map((i) => [i.codigo, i]));
  return imoveis.map((i) => {
    const x = porCodigo.get(i.codigo);
    if (!x) return i;
    const fotos = (x.fotos ?? []).filter((f) => typeof f === 'string' && f.startsWith('https://imagedelivery.net/'));
    return {
      ...i,
      foto: i.foto ?? fotos[0],
      fotos: fotos.length ? fotos : undefined,
      condominio: typeof x.condominio === 'number' ? x.condominio : undefined,
      iptu: typeof x.iptu === 'number' ? x.iptu : undefined,
      carac: x.caracteristicas ?? [],
      distanciaMar: typeof x.distanciaMar === 'number' && x.distanciaMar >= 0 ? x.distanciaMar : undefined,
    };
  });
}
