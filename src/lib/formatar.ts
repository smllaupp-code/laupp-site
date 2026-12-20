// Utilitários puros de texto e número (sem dependências).

export function semAcento(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function slugificar(s: string, maxPalavras = 10): string {
  return semAcento(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, maxPalavras)
    .join('-');
}

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const BRL_CENTAVOS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
const NUM = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export function reais(v: number | null | undefined): string {
  return typeof v === 'number' && Number.isFinite(v) ? BRL.format(v) : 'Preço sob consulta';
}

export function reaisCentavos(v: number): string {
  return BRL_CENTAVOS.format(v);
}

export function numero(v: number): string {
  return NUM.format(v);
}

/** Converte "345000", "39.06", 12 → número; ausente/ inválido → undefined. */
export function paraNumero(v: unknown): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v !== 'string' || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export function paraInteiro(v: unknown): number | undefined {
  const n = paraNumero(v);
  return n === undefined ? undefined : Math.round(n);
}

const CATEGORIAS: Record<string, string> = {
  APARTMENT: 'Apartamento',
  KITNET: 'Kitnet',
  STUDIO: 'Studio',
  HOUSE: 'Casa',
  CONDOMINIUM_HOUSE: 'Casa em condomínio',
  SEMI_DETACHED: 'Casa geminada', // release 1 (27/11/2026): aparecia "Semi detached" no filtro (slug antigo semi-detached → 301)
  TOWNHOUSE: 'Sobrado',
  PENTHOUSE: 'Cobertura',
  DUPLEX: 'Duplex',
  GARDEN: 'Apartamento garden',
  FLAT: 'Flat',
  LAND: 'Terreno',
  LOT: 'Terreno',
  COMMERCIAL: 'Comercial',
  STORE: 'Loja',
  OFFICE: 'Sala comercial',
  WAREHOUSE: 'Galpão',
  FARM: 'Chácara',
};

export function rotuloCategoria(cat: string | undefined): string {
  if (!cat) return 'Imóvel';
  if (CATEGORIAS[cat]) return CATEGORIAS[cat];
  const t = cat.toLowerCase().replace(/_/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}

export function escaparXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c] as string);
}

const BAIRROS_FEMININOS = ['guilhermina', 'aviacao', 'tupi', 'ocian', 'mirim', 'samambaia', 'esmeralda', 'anhanguera', 'florida', 'antartica'];
const BAIRROS_MASCULINOS = ['canto do forte', 'boqueirao', 'maracana', 'caicara', 'real', 'solemar', 'xixova', 'forte', 'quietude', 'ribeiropolis'];

/** "na Guilhermina", "no Canto do Forte", "na Vila Caiçara"; desconhecido → "em X". */
export function noBairro(nome: string): string {
  const n = semAcento(nome).toLowerCase();
  if (/^(vila|cidade|praia|estancia|chacara)\b/.test(n) || BAIRROS_FEMININOS.includes(n)) return `na ${nome}`;
  if (/^(jardim|sitio|balneario|parque|conjunto|residencial)\b/.test(n) || BAIRROS_MASCULINOS.includes(n)) return `no ${nome}`;
  return `em ${nome}`;
}
