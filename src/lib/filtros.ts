// Filtros da busca (/imoveis): lidos da query string, validados e aplicados em memória no servidor.
// Onda A (06/11): bairro e tipo aceitam VÁRIOS valores (vírgula = OU); características (vírgula = E); banheiros, vagas e área.
import type { ImovelCard } from './modelo';
import { semAcento, slugificar } from './formatar';
import { slugBairro } from './bairros';
import { CATALOGO_CARACS } from './vitrine';
import { dentroDaPraia, distanciaValida } from './contato';

export const POR_PAGINA = 20; // 11/11: 20 por página, igual Casa Paris

export type Ordem = 'recentes' | 'relevancia' | 'mais-perto-praia' | 'menor-preco' | 'maior-preco' | 'maior-area' | 'menor-preco-m2';
export type Mar = '' | 'frente' | 'vista';
export type Negocio = '' | 'comprar' | 'alugar';

export interface Filtros {
  tipo: string; // slug(s) do rótulo, separados por vírgula (ex.: "apartamento,kitnet"); vários = OU
  bairro: string; // slug(s) do bairro, separados por vírgula; vários = OU
  quartos: number; // mínimo (0 = qualquer)
  banheiros: number; // mínimo
  suites: number; // mínimo
  cmax: number; // condomínio máximo (R$/mês; 0 = sem limite). Imóvel sem valor de condomínio não entra quando há limite
  vagas: number; // mínimo
  amin: number; // área privativa mínima em m² (0 = sem mínimo)
  amax: number; // área privativa máxima em m² (0 = sem máximo)
  caract: string; // chaves de CARACTERISTICAS separadas por vírgula; várias = E
  min: number; // 0 = sem mínimo
  max: number; // 0 = sem máximo
  praia: number; // distância máxima da praia em metros (0 = qualquer; 300/500/1000/2000). Imóvel sem dado de distância não entra
  mar: Mar;
  negocio: Negocio;
  q: string;
  ordem: Ordem;
  pagina: number;
}

export const DISTANCIAS_PRAIA = [300, 500, 1000, 2000] as const;
const ORDENS: Ordem[] = ['recentes', 'relevancia', 'mais-perto-praia', 'menor-preco', 'maior-preco', 'maior-area', 'menor-preco-m2'];

/** Características filtráveis: só campos booleanos/numéricos que o contrato v1 realmente traz. */
export interface Caracteristica {
  chave: string;
  rotulo: string;
  teste: (i: ImovelCard) => boolean;
}
export const CARACTERISTICAS: Caracteristica[] = [
  { chave: 'frente-mar', rotulo: 'Frente mar', teste: (i) => i.frenteMar },
  { chave: 'vista-mar', rotulo: 'Vista mar', teste: (i) => i.vistaMar || i.frenteMar },
  { chave: 'quadra-mar', rotulo: 'Quadra do mar', teste: (i) => i.quadraMar },
  { chave: 'mobiliado', rotulo: 'Mobiliado', teste: (i) => i.mobiliado },
  { chave: 'semi-mobiliado', rotulo: 'Semimobiliado', teste: (i) => i.semiMobiliado },
  { chave: 'decorado', rotulo: 'Decorado', teste: (i) => i.decorado },
  { chave: 'na-planta', rotulo: 'Na planta', teste: (i) => i.naPlanta },
  { chave: 'permuta', rotulo: 'Aceita permuta', teste: (i) => i.aceitaPermuta },
  { chave: 'financiamento', rotulo: 'Aceita financiamento', teste: (i) => i.aceitaFinanciamento },
  // Release 1 (27/11/2026): o dado (acceptsInstallments) não diz com quem é o parcelamento; rótulo neutro.
  { chave: 'parcelamento', rotulo: 'Parcelamento', teste: (i) => i.aceitaParcelamento },
  { chave: 'pet', rotulo: 'Aceita animais', teste: (i) => i.aceitaPet },
  { chave: 'suite', rotulo: 'Com suíte', teste: (i) => (i.suites ?? 0) > 0 },
];
// v5 (06/11): as características estruturadas da API Vitrine entram como filtro (E entre elas). As que já existem acima
// com outra chave (aceita-permuta, aceita-financiamento, aceita-parcelamento, vista-mar, frente-mar, mobiliado, decorado)
// não se repetem.
const JA_EXISTE = new Set([...CARACTERISTICAS.map((c) => c.chave), 'aceita-permuta', 'aceita-financiamento', 'aceita-parcelamento', 'aceita-pet']);
export type GrupoCarac = 'imovel' | 'lazer' | 'condominio' | 'negocio';
export const GRUPO_DA_CARAC = new Map<string, GrupoCarac>(CARACTERISTICAS.map((c) => [c.chave, ['permuta', 'financiamento', 'parcelamento'].includes(c.chave) ? 'negocio' : 'imovel']));
// Release 1 (27/11/2026): rótulo do site para itens do catálogo com jargão ("infra" é palavra de obra). Já existe
// "Ar-condicionado" (aparelho) separado: "infra-ar" é só a preparação, então não pode virar "Ar-condicionado".
const ROTULO_SITE: Record<string, string> = { 'infra-ar': 'Pronto para ar-condicionado' };
for (const c of CATALOGO_CARACS) {
  if (JA_EXISTE.has(c.chave)) continue;
  CARACTERISTICAS.push({ chave: c.chave, rotulo: ROTULO_SITE[c.chave] ?? c.rotulo, teste: (i) => i.carac?.includes(c.chave) ?? false });
  GRUPO_DA_CARAC.set(c.chave, c.grupo);
}
const CHAVES_CARACT = new Set(CARACTERISTICAS.map((c) => c.chave));

function inteiroLimitado(v: string | null, max: number): number {
  const n = Number((v ?? '').replace(/\D/g, '').slice(0, 10));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0;
}

/** Lista de slugs separados por vírgula (máx. 12, cada um limpo). Ordem preservada, sem repetição. */
export function listaSlugs(v: string | null): string {
  const itens = (v ?? '').slice(0, 400).split(',').map((p) => slugificar(p.slice(0, 60), 8)).filter(Boolean);
  return [...new Set(itens)].slice(0, 12).join(',');
}

export const listaDe = (v: string): string[] => (v ? v.split(',') : []);

export function lerFiltros(sp: URLSearchParams): Filtros {
  const mar = sp.get('mar');
  const negocio = sp.get('negocio');
  const ordem = sp.get('ordem') as Ordem;
  return {
    tipo: listaSlugs(sp.getAll('tipo').join(',')),
    bairro: listaSlugs(sp.getAll('bairro').join(',')),
    quartos: inteiroLimitado(sp.get('quartos'), 5),
    banheiros: inteiroLimitado(sp.get('banheiros'), 5),
    suites: inteiroLimitado(sp.get('suites'), 5),
    cmax: inteiroLimitado(sp.get('cmax'), 100000),
    vagas: inteiroLimitado(sp.get('vagas'), 5),
    amin: inteiroLimitado(sp.get('amin'), 5000),
    amax: inteiroLimitado(sp.get('amax'), 5000),
    caract: listaDe(listaSlugs(sp.getAll('caract').join(','))).filter((c) => CHAVES_CARACT.has(c)).join(','),
    min: inteiroLimitado(sp.get('min'), 100_000_000),
    max: inteiroLimitado(sp.get('max'), 100_000_000),
    praia: ((DISTANCIAS_PRAIA as readonly number[]).includes(Number(sp.get('praia'))) ? Number(sp.get('praia')) : 0),
    mar: mar === 'frente' || mar === 'vista' ? mar : '',
    negocio: negocio === 'comprar' || negocio === 'alugar' ? negocio : '',
    q: (sp.get('q') ?? '').slice(0, 80).trim(),
    ordem: ORDENS.includes(ordem) ? ordem : 'recentes',
    pagina: /^\d{1,4}$/.test(sp.get('pagina') ?? '') ? Math.max(1, Number(sp.get('pagina'))) : 1,
  };
}

export function temFiltroAtivo(f: Filtros): boolean {
  return !!(f.tipo || f.bairro || f.quartos || f.banheiros || f.suites || f.cmax || f.vagas || f.amin || f.amax || f.caract || f.min || f.max || f.praia || f.mar || f.negocio || f.q);
}

const normal = (s: string): string => semAcento(s).toLowerCase();

function precoDe(i: ImovelCard, negocio: Negocio): number | null {
  if (negocio === 'alugar') return i.precoAluguel;
  return i.venda ? i.preco : (i.precoAluguel ?? i.preco);
}

export function aplicarFiltros(imoveis: ImovelCard[], f: Filtros, opcoes: { incluirNaPlanta?: boolean } = {}): ImovelCard[] {
  const termo = normal(f.q);
  const tipos = listaDe(f.tipo);
  const bairrosSel = listaDe(f.bairro);
  const testes = listaDe(f.caract)
    .map((c) => CARACTERISTICAS.find((x) => x.chave === c)?.teste)
    .filter((t): t is (i: ImovelCard) => boolean => !!t);
  // 10/11/2026 (Samuel): lançamento na planta não se mistura com os prontos; só aparece com o filtro "Na planta".
  const mostrarNaPlanta = opcoes.incluirNaPlanta === true || listaDe(f.caract).includes('na-planta');
  const filtrados = imoveis.filter((i) => {
    if (i.naPlanta && !mostrarNaPlanta) return false;
    if (tipos.length && !tipos.includes(slugificar(i.categoriaRotulo))) return false;
    if (bairrosSel.length && !bairrosSel.includes(slugBairro(i.bairro))) return false;
    if (f.quartos && (i.quartos ?? 0) < f.quartos) return false;
    if (f.banheiros && (i.banheiros ?? 0) < f.banheiros) return false;
    if (f.vagas && (i.vagas ?? 0) < f.vagas) return false;
    if (f.suites && (i.suites ?? 0) < f.suites) return false;
    if (f.cmax && (i.condominio === undefined || i.condominio > f.cmax)) return false;
    if (f.amin && (i.areaPrivativa ?? 0) < f.amin) return false;
    if (f.amax && (i.areaPrivativa ?? Number.POSITIVE_INFINITY) > f.amax) return false;
    for (const t of testes) if (!t(i)) return false;
    if (f.praia && !dentroDaPraia(i.distanciaMar, f.praia)) return false;
    if (f.mar === 'frente' && !i.frenteMar) return false;
    if (f.mar === 'vista' && !i.vistaMar) return false;
    if (f.negocio === 'comprar' && !i.venda) return false;
    if (f.negocio === 'alugar' && !i.aluguel) return false;
    if (f.min || f.max) {
      const p = precoDe(i, f.negocio);
      if (p === null) return false; // sob consulta não entra em faixa de preço
      if (f.min && p < f.min) return false;
      if (f.max && p > f.max) return false;
    }
    if (termo && !normal(`${i.titulo} ${i.bairro ?? ''} ${i.categoriaRotulo} ${i.codigo}`).includes(termo)) return false;
    return true;
  });
  const val = (i: ImovelCard): number => precoDe(i, f.negocio) ?? Number.POSITIVE_INFINITY;
  const porData = (a: ImovelCard, b: ImovelCard): number => (b.criadoEm ?? '').localeCompare(a.criadoEm ?? '');
  const ordenados = [...filtrados];
  switch (f.ordem) {
    case 'menor-preco':
      ordenados.sort((a, b) => val(a) - val(b));
      break;
    case 'maior-preco':
      ordenados.sort((a, b) => (precoDe(b, f.negocio) ?? -1) - (precoDe(a, f.negocio) ?? -1));
      break;
    case 'mais-perto-praia': {
      // Só quem tem distância real vem primeiro; os sem dado seguem depois, por data.
      const d = (i: ImovelCard): number => (distanciaValida(i.distanciaMar) ? i.distanciaMar : Number.POSITIVE_INFINITY);
      ordenados.sort((a, b) => d(a) - d(b) || porData(a, b));
      break;
    }
    case 'maior-area':
      ordenados.sort((a, b) => (b.areaPrivativa ?? 0) - (a.areaPrivativa ?? 0));
      break;
    case 'menor-preco-m2': {
      const m2 = (i: ImovelCard): number => (i.venda && i.preco && i.areaPrivativa ? i.preco / i.areaPrivativa : Number.POSITIVE_INFINITY);
      ordenados.sort((a, b) => m2(a) - m2(b));
      break;
    }
    case 'relevancia': {
      // Frente mar, depois vista mar; com foto antes de sem foto; empate = mais recente.
      const peso = (i: ImovelCard): number => (i.frenteMar ? 0 : i.vistaMar ? 1 : 2) * 2 + (i.foto ? 0 : 1);
      ordenados.sort((a, b) => peso(a) - peso(b) || porData(a, b));
      break;
    }
    default:
      ordenados.sort(porData);
  }
  return ordenados;
}

export interface Pagina<T> {
  itens: T[];
  pagina: number;
  totalPaginas: number;
  total: number;
}

export function paginar<T>(itens: T[], pagina: number, porPagina = POR_PAGINA): Pagina<T> {
  const totalPaginas = Math.max(1, Math.ceil(itens.length / porPagina));
  const p = Math.min(Math.max(1, pagina), totalPaginas);
  return { itens: itens.slice((p - 1) * porPagina, p * porPagina), pagina: p, totalPaginas, total: itens.length };
}

/** Monta a query string a partir dos filtros (sem valores vazios), para links de paginação. */
export function queryDe(f: Filtros, mudar: Partial<Filtros> = {}): string {
  const g = { ...f, ...mudar };
  const sp = new URLSearchParams();
  if (g.negocio) sp.set('negocio', g.negocio);
  if (g.tipo) sp.set('tipo', g.tipo);
  if (g.bairro) sp.set('bairro', g.bairro);
  if (g.quartos) sp.set('quartos', String(g.quartos));
  if (g.banheiros) sp.set('banheiros', String(g.banheiros));
  if (g.vagas) sp.set('vagas', String(g.vagas));
  if (g.suites) sp.set('suites', String(g.suites));
  if (g.cmax) sp.set('cmax', String(g.cmax));
  if (g.min) sp.set('min', String(g.min));
  if (g.max) sp.set('max', String(g.max));
  if (g.amin) sp.set('amin', String(g.amin));
  if (g.amax) sp.set('amax', String(g.amax));
  if (g.caract) sp.set('caract', g.caract);
  if (g.praia) sp.set('praia', String(g.praia));
  if (g.mar) sp.set('mar', g.mar);
  if (g.q) sp.set('q', g.q);
  if (g.ordem !== 'recentes') sp.set('ordem', g.ordem);
  if (g.pagina > 1) sp.set('pagina', String(g.pagina));
  const s = sp.toString().replace(/%2C/gi, ',');
  return s ? `?${s}` : '';
}

export function opcoesTipos(imoveis: ImovelCard[]): { slug: string; nome: string }[] {
  const m = new Map<string, string>();
  for (const i of imoveis) m.set(slugificar(i.categoriaRotulo), i.categoriaRotulo);
  return [...m.entries()].map(([slug, nome]) => ({ slug, nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/** Filtros sem um grupo (para contagens e para o estado vazio). */
export function semGrupo(f: Filtros, grupo: keyof Filtros): Filtros {
  const vazio = typeof f[grupo] === 'number' ? 0 : '';
  return { ...f, [grupo]: vazio, pagina: 1 };
}

/** Contagem por bairro ou tipo, respeitando os OUTROS filtros (o grupo próprio fica livre para o OU). */
export function contarOpcoes(imoveis: ImovelCard[], f: Filtros, grupo: 'bairro' | 'tipo'): Map<string, number> {
  const base = aplicarFiltros(imoveis, semGrupo(f, grupo));
  const m = new Map<string, number>();
  for (const i of base) {
    const chave = grupo === 'bairro' ? slugBairro(i.bairro) : slugificar(i.categoriaRotulo);
    m.set(chave, (m.get(chave) ?? 0) + 1);
  }
  return m;
}

/** Quantos imóveis cada característica teria somada aos demais filtros. */
export function contarCaracteristicas(imoveis: ImovelCard[], f: Filtros): Map<string, number> {
  const base = aplicarFiltros(imoveis, semGrupo(f, 'caract'), { incluirNaPlanta: true });
  const ativas = listaDe(f.caract);
  const m = new Map<string, number>();
  for (const c of CARACTERISTICAS) {
    const testes = [...new Set([...ativas, c.chave])].map((k) => CARACTERISTICAS.find((x) => x.chave === k)?.teste).filter((t): t is (i: ImovelCard) => boolean => !!t);
    // Na planta só conta quando o próprio filtro "Na planta" está (ou vai estar) ligado.
    const lista = c.chave === 'na-planta' || ativas.includes('na-planta') ? base : base.filter((i) => !i.naPlanta);
    m.set(c.chave, lista.filter((i) => testes.every((t) => t(i))).length);
  }
  return m;
}
