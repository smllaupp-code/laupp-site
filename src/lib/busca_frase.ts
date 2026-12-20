// Busca por FRASE sem I.A. (auditoria 09/11, item V): "apto 2 dorm frente mar até 500 mil no Forte" vira os filtros
// que a lista já entende (tipo, quartos, mar, valor, bairro, características). Só dicionário + expressões regulares:
// nada de chamada externa, nada pago. Cada pedaço reconhecido é "consumido" do texto para não ser lido duas vezes
// (ex.: "2 quartos" não vira R$ 2 mil). Módulo puro: testado em tests/busca_frase.test.mjs.
import { BAIRROS_FIXOS, bairroFixo } from './bairros';
import { CARACTERISTICAS, listaDe, type Filtros } from './filtros';
import { semAcento } from './formatar';

export type CampoFrase = 'negocio' | 'tipo' | 'quartos' | 'suites' | 'banheiros' | 'vagas' | 'mar' | 'preco' | 'area' | 'bairro' | 'caract';

export interface ItemEntendido {
  rotulo: string;
  campo: CampoFrase;
  /** Valor do item quando o campo é lista (slug do tipo, do bairro ou chave da característica). */
  valor?: string;
}

export interface Interpretacao {
  filtros: Partial<Filtros>;
  /** Rótulos legíveis, na ordem em que aparecem no "Entendi: …". */
  entendi: string[];
  /** Os mesmos itens, com o campo (para o link "remover este"). */
  itens: ItemEntendido[];
}

const VALOR_MAXIMO = 100_000_000; // mesmo teto de lerFiltros
const MAX_NUM = 5; // quartos/suítes/vagas/banheiros: lerFiltros limita a 5

// ------------------------------------------------------------------ dicionários
/** Tipo: slug (= slugificar(categoriaRotulo)), rótulo e sinônimos (já sem acento e em minúsculas). */
const TIPOS: [string, string, string[]][] = [
  ['casa-em-condominio', 'Casa em condomínio', ['casa em condominio', 'casa de condominio', 'casa condominio']],
  ['apartamento-garden', 'Apartamento garden', ['apartamento garden', 'garden']],
  ['sala-comercial', 'Sala comercial', ['sala comercial', 'conjunto comercial']],
  ['apartamento', 'Apartamento', ['apartamentos', 'apartamento', 'aptos', 'apto', 'apts', 'apt', 'ap', 'apart']],
  ['kitnet', 'Kitnet', ['kitnet', 'kitnets', 'kitinete', 'kitnete', 'quitinete', 'quitinetes', 'kitchenette', 'kit', 'kits']],
  ['studio', 'Studio', ['studio', 'studios', 'estudio', 'estudios', 'stúdio']],
  ['cobertura', 'Cobertura', ['coberturas', 'cobertura']],
  ['duplex', 'Duplex', ['duplex']],
  ['sobrado', 'Sobrado', ['sobrados', 'sobrado']],
  ['casa', 'Casa', ['casas', 'casa']],
  ['flat', 'Flat', ['flats', 'flat']],
  ['terreno', 'Terreno', ['terrenos', 'terreno', 'lotes', 'lote']],
  ['loja', 'Loja', ['lojas', 'loja', 'ponto comercial']],
  ['galpao', 'Galpão', ['galpoes', 'galpao']],
  ['chacara', 'Chácara', ['chacaras', 'chacara', 'sitio']],
];

/** Características: chave de CARACTERISTICAS e sinônimos. A ORDEM importa (o mais específico primeiro). */
const SINONIMOS_CARAC: [string, string[]][] = [
  ['varanda-gourmet', ['varanda gourmet', 'sacada gourmet', 'terraco gourmet', 'sacada com churrasqueira', 'varanda com churrasqueira', 'varanda grill', 'sacada grill']],
  ['piscina-infantil', ['piscina infantil', 'piscina para criancas']],
  ['semi-mobiliado', ['semi mobiliado', 'semi mobiliada', 'semimobiliado', 'semimobiliada']],
  ['planejados', ['armarios planejados', 'moveis planejados', 'planejados', 'planejado']],
  ['mobiliado', ['mobiliado', 'mobiliada', 'mobiliados', 'mobilhado', 'mobilhada', 'com moveis', 'mobilia']],
  ['decorado', ['decorado', 'decorada']],
  ['infra-ar', ['infra para ar condicionado', 'infra de ar condicionado', 'infra para ar', 'infra ar']],
  ['ar-condicionado', ['ar condicionado', 'ar condicionados', 'climatizado']],
  ['espaco-gourmet', ['espaco gourmet']],
  ['salao-festas', ['salao de festas', 'salao de festa', 'salao festas']],
  ['salao-jogos', ['salao de jogos', 'sala de jogos', 'salao jogos']],
  ['lazer-completo', ['lazer completo', 'clube', 'area de lazer completa']],
  ['piscina', ['piscina', 'piscinas']],
  ['churrasqueira', ['churrasqueira', 'churrasqueiras']],
  ['sacada', ['sacada', 'sacadas', 'varanda', 'varandas', 'terraco']],
  ['academia', ['academia', 'academias', 'fitness']],
  ['sauna', ['sauna']],
  ['playground', ['playground', 'parquinho']],
  ['brinquedoteca', ['brinquedoteca']],
  ['quadra', ['quadra poliesportiva', 'quadra de esportes', 'quadra']],
  ['cinema', ['cinema']],
  ['solarium', ['solarium', 'solario']],
  ['elevador', ['elevador', 'elevadores']],
  ['predio-novo', ['predio novo', 'condominio novo', 'construcao nova', 'novinho']],
  ['zelador', ['zelador']],
  ['gas-encanado', ['gas encanado']],
  ['wifi', ['wi fi', 'wifi']],
  ['acessibilidade', ['acessibilidade', 'acessivel']],
  ['bicicletario', ['bicicletario']],
  ['pranchas', ['espaco para pranchas', 'pranchas']],
  ['area-servico', ['area de servico']],
  ['deposito', ['deposito']],
  ['tela-protecao', ['tela de protecao', 'telas de protecao']],
  ['na-planta', ['na planta', 'lancamento', 'lancamentos', 'em construcao']],
  ['pet', ['aceita pet', 'aceita pets', 'aceita animais', 'aceita animal', 'aceita cachorro', 'pet friendly', 'pets', 'pet', 'animais', 'cachorro', 'gato']],
  ['permuta', ['aceita permuta', 'aceita troca', 'permuta', 'troca']],
  ['financiamento', ['aceita financiamento', 'financiamento', 'financiavel', 'financiado', 'financia']],
  ['parcelamento', ['aceita parcelamento', 'parcelamento direto', 'parcelamento', 'parcelado', 'parcela direto']],
  ['suite', ['com suite', 'suite', 'suites']],
];

const ROTULO_TIPO = new Map(TIPOS.map(([slug, rotulo]) => [slug, rotulo]));
const CHAVES_VALIDAS = new Set(CARACTERISTICAS.map((c) => c.chave));

/** Termos de bairro (nome, slug e apelidos), do MAIOR para o menor: "nova mirim" é lido antes de "mirim". */
const TERMOS_BAIRRO: [string, string][] = (() => {
  const t = new Map<string, string>();
  const add = (termo: string, slug: string): void => {
    const n = semAcento(termo).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (n && !t.has(n)) t.set(n, slug);
  };
  for (const b of BAIRROS_FIXOS) {
    add(b.nome, b.slug);
    add(b.slug, b.slug);
    for (const a of b.apelidos) add(a, b.slug);
  }
  // Como o povo fala (só bairros que já existem na lista fixa).
  add('vila guilhermina', 'guilhermina');
  add('balneario boqueirao', 'boqueirao');
  add('ocean', 'cidade-ocian');
  add('caiçara', 'vila-caicara');
  return [...t.entries()].sort((a, b) => b[0].length - a[0].length);
})();

// ------------------------------------------------------------------ utilidades
const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const alternativas = (lista: string[]): string => [...lista].sort((a, b) => b.length - a.length).map(esc).join('|');

/** Minúsculas, sem acento, sem pontuação solta (vírgula/ponto só ficam entre dígitos), espaços simples. */
export function normalizarFrase(texto: string): string {
  let s = semAcento(String(texto ?? '').slice(0, 200)).toLowerCase();
  s = s.replace(/ª/g, 'a').replace(/º|°/g, 'o').replace(/²/g, '2');
  s = s.replace(/([a-z])-(?=[a-z])/g, '$1 ');
  s = s.replace(/[^a-z0-9$.,+\- ]+/g, ' ');
  s = s.replace(/(?<!\d)[.,]|[.,](?!\d)/g, ' ');
  // Números por extenso que importam (antes de quartos/suítes/vagas/banheiros e "milhão").
  s = s.replace(/\bmeio milhao\b/g, '500 mil');
  s = s.replace(/\b(?:1|um) milhao e meio\b/g, '1,5 mi');
  const ext: Record<string, string> = { um: '1', uma: '1', dois: '2', duas: '2', tres: '3', quatro: '4', cinco: '5' };
  s = s.replace(/\b(um|uma|dois|duas|tres|quatro|cinco)\b(?=\s+(?:quartos?|dormitorios?|dorms?|suites?|vagas?|banheiros?|milhao|milhoes))/g, (m) => ext[m] ?? m);
  // Cidade: não é filtro (o site é só de Praia Grande).
  s = s.replace(/\b(?:praia grande|pg|sp)\b/g, ' ');
  return ` ${s.replace(/\s+/g, ' ').trim()} `;
}

const NUM = String.raw`(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)(?!\d|[.,]\d)`;
const UNID = String.raw`(?:(milhoes|milhao|milh|mil|mi|k|reais)\b)?`;
const RS = String.raw`(r\$\s*)?`;
// Número que NÃO é preço (quartos, área, distância, andar…).
const NAO_PRECO = String.raw`(?!\s*(?:quartos?|dorm|suites?|vagas?|banheiros?|m2|metros?|mts?|anos?|andar|minutos?)\b)`;

/** Converte "500" + "mil" (e variações) em reais. Sem unidade: aluguel = reais; venda abaixo de 1.000 = milhares. */
export function valorEmReais(num: string, unidade: string | undefined, temRS: boolean, aluguel: boolean): number | null {
  const n = /^\d{1,3}(?:\.\d{3})+$/.test(num) ? Number(num.replace(/\./g, '')) : Number(num.replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  let v: number;
  switch (unidade) {
    case 'mil':
    case 'k':
      v = n * 1000;
      break;
    case 'mi':
    case 'milh':
    case 'milhao':
    case 'milhoes':
      v = n * 1_000_000;
      break;
    case 'reais':
      v = n;
      break;
    default:
      if (!temRS && n <= 30) return null; // "até 2" sozinho não é preço
      // Venda: "até 500" = R$ 500 mil. De 1.000 em diante fica em reais ("até 2500" = R$ 2.500, cara de aluguel).
      v = aluguel || n >= 1000 ? n : n * 1000;
  }
  v = Math.round(v);
  return v >= 100 ? Math.min(v, VALOR_MAXIMO) : null;
}

function rotuloPreco(v: number): string {
  if (v >= 1_000_000) return `R$ ${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi`;
  if (v >= 1000 && v % 1000 === 0) return `R$ ${v / 1000} mil`;
  return `R$ ${v.toLocaleString('pt-BR')}`;
}

const capitalizar = (slug: string): string => {
  const t = slug.replace(/-/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

// ------------------------------------------------------------------ descrição legível (Entendi + aviso sem resultado)
/** Itens legíveis de um conjunto de filtros (ordem: negócio, tipo, números, mar, valor, área, bairro, características). */
export function descreverItens(f: Partial<Filtros>): ItemEntendido[] {
  const itens: ItemEntendido[] = [];
  if (f.negocio) itens.push({ campo: 'negocio', rotulo: f.negocio === 'alugar' ? 'para alugar' : 'para comprar' });
  for (const t of listaDe(f.tipo ?? '')) itens.push({ campo: 'tipo', valor: t, rotulo: ROTULO_TIPO.get(t) ?? capitalizar(t) });
  const num = (campo: 'quartos' | 'suites' | 'banheiros' | 'vagas', um: string, varios: string): void => {
    const n = f[campo];
    if (n) itens.push({ campo, rotulo: `${n}+ ${n === 1 ? um : varios}` });
  };
  num('quartos', 'quarto', 'quartos');
  num('suites', 'suíte', 'suítes');
  num('banheiros', 'banheiro', 'banheiros');
  num('vagas', 'vaga', 'vagas');
  if (f.mar) itens.push({ campo: 'mar', rotulo: f.mar === 'frente' ? 'frente mar' : 'vista mar' });
  if (f.min || f.max) {
    const rotulo = f.min && f.max ? `${rotuloPreco(f.min)} a ${rotuloPreco(f.max)}` : f.min ? `a partir de ${rotuloPreco(f.min)}` : `até ${rotuloPreco(f.max as number)}`;
    itens.push({ campo: 'preco', rotulo });
  }
  if (f.amin || f.amax) {
    const rotulo = f.amin && f.amax ? `${f.amin} a ${f.amax} m²` : f.amin ? `a partir de ${f.amin} m²` : `até ${f.amax} m²`;
    itens.push({ campo: 'area', rotulo });
  }
  for (const b of listaDe(f.bairro ?? '')) itens.push({ campo: 'bairro', valor: b, rotulo: bairroFixo(b)?.nome ?? capitalizar(b) });
  for (const c of listaDe(f.caract ?? '')) {
    const rot = CARACTERISTICAS.find((x) => x.chave === c)?.rotulo;
    if (rot) itens.push({ campo: 'caract', valor: c, rotulo: rot });
  }
  return itens;
}

export function descreverFiltros(f: Partial<Filtros>): string[] {
  return [...descreverItens(f).map((i) => i.rotulo), ...(f.q ? [`“${f.q}”`] : [])];
}

/** O que muda nos filtros para tirar UM item do "Entendi". */
export function removerItem(f: Filtros, item: ItemEntendido): Partial<Filtros> {
  switch (item.campo) {
    case 'tipo':
    case 'bairro':
    case 'caract':
      return { [item.campo]: listaDe(f[item.campo]).filter((x) => x !== item.valor).join(',') };
    case 'preco':
      return { min: 0, max: 0 };
    case 'area':
      return { amin: 0, amax: 0 };
    case 'mar':
    case 'negocio':
      return { [item.campo]: '' };
    default:
      return { [item.campo]: 0 };
  }
}

/** Mensagem pronta (WhatsApp e formulário) quando a busca não acha nada. */
export function mensagemAvisoBusca(descricao: string[]): string {
  return descricao.length
    ? `Olá, Samuel! Procurei no site e ainda não tem: ${descricao.join(' · ')}. Me avise quando entrar um imóvel assim.`
    : 'Olá, Samuel! Me avise quando entrar um imóvel em Praia Grande no perfil que eu procuro.';
}

// ------------------------------------------------------------------ interpretação
export function ehCodigo(q: string): boolean {
  return codigoDaBusca(q) !== undefined;
}

/** "1068", "cód 1068", "código: 1068", "#1068" → 1068. */
export function codigoDaBusca(q: string): number | undefined {
  const m = semAcento(String(q ?? '')).trim().toLowerCase().match(/^(?:#|cod(?:igo)?\.?\s*:?\s*|ref\.?\s*:?\s*)?(\d{1,7})$/);
  return m ? Number(m[1]) : undefined;
}

export function interpretarFrase(texto: string): Interpretacao {
  let s = normalizarFrase(texto);
  const f: Partial<Filtros> = {};
  const tipos: [string, number][] = [];
  const bairros: [string, number][] = [];
  const caract: string[] = [];
  // Trecho reconhecido vira espaços do MESMO tamanho: as posições não mudam (ordem de bairros/tipos = ordem na frase).
  const consumir = (re: RegExp, fn: (m: string[], pos: number) => boolean | void): void => {
    s = s.replace(re, (...args: unknown[]) => {
      const pos = args[args.length - 2] as number;
      const grupos = args.slice(0, -2) as string[];
      return fn(grupos, pos) === false ? (args[0] as string) : ' '.repeat((args[0] as string).length);
    });
  };
  const add = (lista: string[], v: string): void => {
    if (!lista.includes(v)) lista.push(v);
  };

  // 1. Negócio (antes do valor: aluguel muda a leitura de "até 2500").
  consumir(/\b(?:para |pra )?(?:alugar|aluguel|alugo|aluga|locacao|locar)\b/g, () => {
    f.negocio = 'alugar';
  });
  consumir(/\b(?:para |pra )?(?:comprar|compra|a venda|venda|vendo)\b/g, () => {
    f.negocio ??= 'comprar';
  });
  const aluguel = f.negocio === 'alugar';

  // 2. Mar (antes de "quadra" esportiva).
  consumir(/\b(?:sem |nao (?:e )?)?(?:frente (?:para |pra |pro |ao |a |de )?(?:o )?mar|pe na areia|beira mar)\b/g, (m) => {
    if (!/^\s*(?:sem|nao)/.test(m[0])) f.mar = 'frente';
  });
  consumir(/\b(?:sem |nao (?:tem )?)?vista (?:para |pra |pro |ao |do |de )?(?:o )?mar\b/g, (m) => {
    if (!/^\s*(?:sem|nao)/.test(m[0]) && !f.mar) f.mar = 'vista';
  });
  consumir(/\b(?:quadra (?:do |da |de )?(?:mar|praia)|1a quadra|primeira quadra|1 quadra da praia)\b/g, () => add(caract, 'quadra-mar'));

  // 3. Área (antes do valor). "a 80 metros da praia" é distância: fica de fora.
  consumir(
    /\b(?:(acima de|mais de|a partir de|minimo de|minimo|no minimo|pelo menos)\s+|(ate|no maximo|maximo|menos de|abaixo de)\s+)?(\d{2,4})\s*(?:m2|metros quadrados|metros|metro|mts|mt)\b(?!\s*(?:da|de|do|ate a|ate o)\s+(?:praia|mar|orla))/g,
    (m) => {
      const n = Number(m[3]);
      if (!n) return false;
      if (m[2]) f.amax = n;
      else f.amin = n;
    },
  );

  // 4. Quartos, suítes, banheiros e vagas com número.
  const qtd = (v: string): number => Math.min(MAX_NUM, Number(v));
  consumir(/\b(\d{1,2})\s*(?:\+|ou mais)?\s*(?:quartos?|qtos?|qts?|dormitorios?|dorms?|q|d)\b/g, (m) => {
    const n = qtd(m[1]);
    if (n < 1) return false;
    f.quartos = Math.max(f.quartos ?? 0, n);
  });
  consumir(/\bquarto e sala\b/g, () => {
    f.quartos ??= 1;
  });
  consumir(/\b(\d)\s*(?:\+|ou mais)?\s*suites?\b/g, (m) => {
    const n = qtd(m[1]);
    if (n < 1) return false;
    f.suites = n;
  });
  consumir(/\b(\d)\s*(?:\+|ou mais)?\s*(?:banheiros?|wcs?|banhos?)\b/g, (m) => {
    const n = qtd(m[1]);
    if (n < 1) return false;
    f.banheiros = n;
  });
  consumir(/\b(\d)\s*(?:\+|ou mais)?\s*(?:vagas?|garagens?)\b/g, (m) => {
    const n = qtd(m[1]);
    if (n < 1) return false;
    f.vagas = n;
  });

  // 5. Valor: faixa, máximo, mínimo e valor solto ("apto 400 mil" = orçamento).
  const preco = (num: string, unid: string | undefined, rs: string | undefined): number | null => valorEmReais(num, unid, !!rs, aluguel);
  consumir(new RegExp(String.raw`\b(?:entre|de)?\s*${RS}${NUM}\s*${UNID}\s*(?:e|a|ate|-)\s*${RS}${NUM}\s*${UNID}${NAO_PRECO}`, 'g'), (m) => {
    const [, rs1, n1, u1, rs2, n2, u2] = m;
    if (!u1 && !u2 && !rs1 && !rs2 && !/\b(?:entre|de)\b/.test(m[0])) return false;
    const v2 = preco(n2, u2, rs2);
    let v1 = preco(n1, u1 ?? u2, rs1);
    if (v1 !== null && v2 !== null && !u1 && v1 > v2) v1 = preco(n1, undefined, rs1);
    if (v1 === null || v2 === null) return false;
    f.min = Math.min(v1, v2);
    f.max = Math.max(v1, v2);
  });
  consumir(new RegExp(String.raw`\b(?:ate|no maximo|maximo|max|menos de|abaixo de|teto de|teto|orcamento de|orcamento|por)\s+(?:de\s+)?${RS}${NUM}\s*${UNID}${NAO_PRECO}`, 'g'), (m) => {
    const v = preco(m[2], m[3], m[1]);
    if (v === null) return false;
    f.max = v;
  });
  consumir(new RegExp(String.raw`\b(?:acima de|a partir de|apartir de|mais de|minimo de|minimo|min|desde)\s+${RS}${NUM}\s*${UNID}${NAO_PRECO}`, 'g'), (m) => {
    const v = preco(m[2], m[3], m[1]);
    if (v === null) return false;
    f.min = v;
  });
  if (f.min === undefined && f.max === undefined) {
    consumir(new RegExp(String.raw`${RS}\b${NUM}\s*${UNID}${NAO_PRECO}`, 'g'), (m) => {
      if (!m[1] && !m[3]) return false; // número solto sem "R$" nem "mil": não é preço
      const v = preco(m[2], m[3], m[1]);
      if (v === null) return false;
      f.max = v;
    });
  }
  if (f.min && f.max && f.min > f.max) [f.min, f.max] = [f.max, f.min];

  // 6. Bairro (nome, slug ou apelido; o mais longo primeiro). Antes do tipo: "Sítio do Campo" é bairro, não chácara.
  for (const [termo, slug] of TERMOS_BAIRRO) consumir(new RegExp(String.raw`\b${esc(termo)}\b`, 'g'), (_m, pos) => void bairros.push([slug, pos]));

  // 7. Tipo de imóvel (vários = OU).
  for (const [slug, , sins] of TIPOS) consumir(new RegExp(String.raw`\b(?:${alternativas(sins)})\b`, 'g'), (_m, pos) => void tipos.push([slug, pos]));

  // 8. Vaga sem número e características ("sem elevador" = não filtra).
  consumir(/\b(sem |nao tem )?(?:com )?(?:vagas?|garagem|garagens|estacionamento)\b/g, (m) => {
    if (!m[1]) f.vagas ??= 1;
  });
  for (const [chave, sins] of SINONIMOS_CARAC) {
    if (!CHAVES_VALIDAS.has(chave)) continue;
    consumir(new RegExp(String.raw`\b(sem |nao |nao aceita |nao tem )?(?:${alternativas(sins)})\b`, 'g'), (m) => {
      if (!m[1]) add(caract, chave);
    });
  }

  const naOrdem = (l: [string, number][]): string => [...new Set([...l].sort((a, b) => a[1] - b[1]).map(([v]) => v))].join(',');
  if (tipos.length) f.tipo = naOrdem(tipos);
  if (bairros.length) f.bairro = naOrdem(bairros);
  if (caract.length) f.caract = caract.join(',');
  const itens = descreverItens(f);
  return { filtros: f, entendi: itens.map((i) => i.rotulo), itens };
}

/**
 * Junta a frase (campo q) aos filtros lidos da URL. Código ("1068") e frase sem nada reconhecível ficam como estão
 * (busca por texto). Valores da frase vencem os números; listas (tipo, bairro, características) somam.
 */
export function aplicarFrase(f: Filtros): { filtros: Filtros; frase?: Interpretacao } {
  if (!f.q || ehCodigo(f.q)) return { filtros: f };
  const frase = interpretarFrase(f.q);
  if (!frase.itens.length) return { filtros: f };
  const p = frase.filtros;
  const unir = (a: string, b: string | undefined): string => [...new Set([...listaDe(a), ...listaDe(b ?? '')])].join(',');
  return {
    frase,
    filtros: { ...f, ...p, tipo: unir(f.tipo, p.tipo), bairro: unir(f.bairro, p.bairro), caract: unir(f.caract, p.caract), q: '', pagina: f.pagina },
  };
}
