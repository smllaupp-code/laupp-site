// Calculadora "quanto vale meu imóvel" (roteiro Ferramentas 10/11/2026, /vender-imovel-praia-grande).
// Regra: m² médio de Praia Grande pelo número de dormitórios × área útil, com faixa de ±15% (dado da CIDADE, não do bairro).
// Ajustes por bairro, vista e conservação NÃO entram: só com regra aprovada pelo Samuel (não inventar fator).
// Só vale para apartamento (o índice é de apartamentos); casa, terreno e comercial = avaliação na visita.
import M2 from '../data/m2_praia_grande.json' with { type: 'json' };

export type TipoAvaliado = 'apartamento' | 'cobertura' | 'kitnet' | 'casa' | 'sobrado' | 'terreno' | 'comercial';

export interface EntradaAvaliacao {
  tipo: TipoAvaliado;
  /** 0 = kitnet/studio; 4 = 4 ou mais. */
  dormitorios: number;
  /** Área útil em m². */
  area: number;
}

export interface Faixa {
  minimo: number;
  maximo: number;
  /** Valor central (área × m² médio), sem a margem. */
  central: number;
  m2: number;
  mes: string;
}

export const TIPOS_COM_CALCULO: readonly TipoAvaliado[] = ['apartamento', 'cobertura', 'kitnet'];
const AREA_MIN = 15;
const AREA_MAX = 600;

/** Arredonda para o milhar mais próximo (faixa de referência, não laudo). */
const milhar = (v: number): number => Math.round(v / 1000) * 1000;

export function m2Base(dormitorios: number): number {
  const tabela = M2.porDormitorios as Record<string, number>;
  const d = Math.min(Math.max(Math.round(dormitorios), 1), 4); // kitnet/studio usa o m² de 1 dormitório
  return tabela[String(d)] ?? M2.media;
}

/** Faixa de preço; undefined quando o tipo não tem cálculo ou a área é inválida. */
export function faixaValor(e: EntradaAvaliacao): Faixa | undefined {
  if (!TIPOS_COM_CALCULO.includes(e.tipo)) return undefined;
  if (!Number.isFinite(e.area) || e.area < AREA_MIN || e.area > AREA_MAX) return undefined;
  const m2 = m2Base(e.dormitorios);
  const central = e.area * m2;
  return { minimo: milhar(central * (1 - M2.margem)), maximo: milhar(central * (1 + M2.margem)), central: milhar(central), m2, mes: M2.mes };
}

/** Perfil dos investidores (Samuel, 10/11): apartamento de 1, 2 ou 3 dormitórios em Praia Grande. */
export function elegivelAVista(e: Pick<EntradaAvaliacao, 'tipo' | 'dormitorios'>): boolean {
  return (e.tipo === 'apartamento' || e.tipo === 'cobertura') && e.dormitorios >= 1 && e.dormitorios <= 3;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export function mesPorExtenso(anoMes: string): string {
  const [a, m] = anoMes.split('-');
  return `${MESES[Number(m) - 1]} de ${a}`;
}

export const DADOS_M2 = { mes: M2.mes, citarFonte: M2.citarFonte, margem: M2.margem, porDormitorios: M2.porDormitorios };
