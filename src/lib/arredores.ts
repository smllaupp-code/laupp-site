// Arredores do bairro (SEO local 09/11, pedido do Samuel: "principais comércios e distância da praia").
// Dados PRÉ-CALCULADOS em src/data/arredores_bairros.json por scripts/arredores_bairros.py (OpenStreetMap via Overpass,
// 1 consulta por bairro, pausa de 10–20 s). Nada é consultado em tempo real. Distâncias em linha reta a partir do
// CENTRO APROXIMADO do bairro (o mesmo do mapa), nunca do endereço de um imóvel.
import dados from '../data/arredores_bairros.json';

export interface ItemArredor {
  nome: string;
  /** Distância em linha reta do centro aproximado do bairro (m, arredondada a 10 m). */
  distancia_m: number;
  /** Distância em linha reta do lugar até a orla (Av. Presidente Castelo Branco). */
  praia_m: number;
}

export interface CategoriaArredor {
  raio_m: number;
  /** Quantos lugares dessa categoria o OpenStreetMap tem no raio (com e sem nome). */
  total: number;
  /** Os mais próximos com nome (até 5). */
  itens: ItemArredor[];
}

export interface ArredoresBairro {
  slug: string;
  nome: string;
  centro_tipo?: string;
  distancia_orla_m: number;
  categorias: Record<string, CategoriaArredor>;
  consultado_em?: string;
}

export const FONTE_OSM = '© colaboradores do OpenStreetMap (ODbL)';
export const URL_LICENCA_OSM = 'https://www.openstreetmap.org/copyright';

/** Ordem e rótulo das categorias na página. */
export const CATEGORIAS_ARREDOR: { chave: string; rotulo: string; singular: string }[] = [
  { chave: 'supermercado', rotulo: 'Supermercados', singular: 'supermercado' },
  { chave: 'farmacia', rotulo: 'Farmácias', singular: 'farmácia' },
  { chave: 'padaria', rotulo: 'Padarias', singular: 'padaria' },
  { chave: 'banco', rotulo: 'Bancos', singular: 'banco' },
  { chave: 'escola', rotulo: 'Escolas', singular: 'escola' },
  { chave: 'saude', rotulo: 'Hospital e pronto atendimento', singular: 'hospital ou pronto atendimento' },
  { chave: 'shopping', rotulo: 'Shopping', singular: 'shopping' },
];

const TODOS = (dados as { bairros: Record<string, ArredoresBairro> }).bairros;

export function arredoresDoBairro(slug: string): ArredoresBairro | undefined {
  return TODOS[slug];
}

export function todosArredores(): ArredoresBairro[] {
  return Object.values(TODOS);
}

/** "350 m" / "1,2 km" (sempre com espaço que não quebra). */
export function distanciaTexto(m: number): string {
  if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(Math.round(m / 100) / 10).toLocaleString('pt-BR')} km`;
}

/** Tempo a pé aproximado (5 km/h, linha reta): só como referência, arredondado ao minuto. */
export function minutosAPe(m: number): number {
  return Math.max(1, Math.round(m / 83));
}

/** Resposta da FAQ "Qual a distância até a praia?" a partir do dado pré-calculado (undefined = sem dado). */
export function respostaDistanciaPraia(a: ArredoresBairro | undefined, no: string): string | undefined {
  if (!a) return undefined;
  return `O bairro é de orla: a praia fica no próprio bairro. Do centro aproximado ${no} até a Av. Presidente Castelo Branco, a avenida da praia, são cerca de ${distanciaTexto(a.distancia_orla_m)} em linha reta (uns ${minutosAPe(a.distancia_orla_m)} minutos a pé). Cada ficha de imóvel diz se ele é frente mar, vista mar ou a quantas quadras da praia fica.`;
}

/** Resposta da FAQ "O que tem perto?" (só cita categorias com lugar de nome conhecido; undefined = nada a dizer). */
export function respostaComercio(a: ArredoresBairro | undefined, no: string): string | undefined {
  if (!a) return undefined;
  const partes = CATEGORIAS_ARREDOR.filter((c) => (a.categorias[c.chave]?.itens.length ?? 0) > 0).map((c) => {
    const p = a.categorias[c.chave].itens[0];
    return `${c.singular} (${p.nome}, a ${distanciaTexto(p.distancia_m)})`;
  });
  if (partes.length === 0) return undefined;
  return `Pelo OpenStreetMap, o mais perto do centro ${no} é: ${partes.join('; ')}. Distâncias em linha reta; a lista completa está no quadro "Comércio e serviços perto" desta página.`;
}
