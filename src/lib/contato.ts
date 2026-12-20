// Quem atende o WhatsApp da ficha: regra única (20/11/2026, pedido do Samuel).
// Venda com preço público ABAIXO do limite = Samy (assistente virtual da Laupp, o Samuel acompanha). Locação, sob consulta
// e preço igual ou acima do limite = Samuel. Desligável: SAMY_ATIVA=0 (padrão) ou SAMY_PRECO_MAX=0.
// Módulo puro (sem config/ambiente) para ser testado com node --test.
export const SAMY_PRECO_MAX_PADRAO = 350_000;
export const SAMY_WHATSAPP = '5511973190071';
export const SAMY_TELEFONE_VISIVEL = '(11) 97319-0071';

export interface EntradaContato {
  venda: boolean;
  preco: number | null;
  sobConsulta?: boolean;
  codigo: number;
  titulo?: string;
}

/** true quando este imóvel é atendido pela Samy. */
export function atendidoPelaSamy(i: Pick<EntradaContato, 'venda' | 'preco' | 'sobConsulta'>, ativa: boolean, limite: number = SAMY_PRECO_MAX_PADRAO): boolean {
  if (!ativa || !(limite > 0)) return false;
  if (!i.venda || i.sobConsulta || i.preco === null || !Number.isFinite(i.preco) || i.preco <= 0) return false;
  return i.preco < limite;
}

export function mensagemSamy(i: Pick<EntradaContato, 'codigo' | 'titulo'>): string {
  return `Olá, Samy! Vim pelo site e tenho interesse no imóvel código ${i.codigo}${i.titulo ? ` (${i.titulo})` : ''}. Pode me passar mais informações?`;
}

/** Link do WhatsApp da Samy com o código do imóvel. */
export function linkSamy(i: Pick<EntradaContato, 'codigo' | 'titulo'>): string {
  return `https://wa.me/${SAMY_WHATSAPP}?text=${encodeURIComponent(mensagemSamy(i))}`;
}

/** Distância real até a praia (metros) → "~300 m da praia". Só onde há dado real; menos de 10 m é ruído de cadastro (ver frente mar). */
export function praiaTxt(m: number | null | undefined): string | undefined {
  if (typeof m !== 'number' || !Number.isFinite(m) || m < 10 || m > 3000) return undefined;
  if (m >= 1000) return `~${(Math.round(m / 100) / 10).toString().replace('.', ',')} km da praia`;
  const passo = m < 100 ? 10 : 50;
  return `~${Math.round(m / passo) * passo} m da praia`;
}

/** Distância cadastrada utilizável (m): ignora ausente e menos de 10 m (ruído de cadastro). */
export const distanciaValida = (m: number | undefined | null): m is number => typeof m === 'number' && Number.isFinite(m) && m >= 10;
/** Entra no filtro "até N m da praia"? Sem dado real, não entra. */
export const dentroDaPraia = (m: number | undefined | null, max: number): boolean => distanciaValida(m) && m <= max;
