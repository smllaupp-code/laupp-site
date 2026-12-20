// Lançamentos (seção /lancamentos do laupp.com.br). Portado do lauppimovel.com.br em 09/11/2026.
// Dados: src/data/lancamentos.json, gerado por scripts/lancamentos_portar.py a partir das tabelas das construtoras
// (Drive "7. LANÇAMENTOS", só leitura). Só entra no site o lançamento com `publicar: true` (leitura conferida);
// os duvidosos ficam no JSON com `revisar` (motivo) para o Samuel decidir, e NÃO aparecem em página nenhuma.
// Não importar este arquivo em <script> de navegador (levaria o JSON inteiro): o navegador usa lanc_cliente.ts.
import data from '../data/lancamentos.json';
import { MARCA } from './config';
import { noBairro } from './formatar';
import { arredondarRenda, ehDireto, parcelaBanco, precoM2, rendaNecessaria } from './lanc_calc';

export type Img = { src: string; w: number; h: number; alt?: string };
export type Valor = { rotulo?: string; tipo?: string; valor: number; financiado?: boolean };
export type Periodica = { tipo: string; n: number; valor: number };
export type Unidade = {
  apto: string;
  dorms?: number | null;
  area?: number | null;
  vagas?: number | null;
  preco: number | null;
  entrada?: number | null;
  entradaNota?: string;
  mensais?: { n: number; valor: number } | null;
  periodicas?: Periodica[];
  chaves?: Valor | null;
  saldo?: Valor | null;
  obs?: string[];
  somaConfere?: boolean;
};
export type Lancamento = {
  slug: string;
  nome: string;
  construtora: string;
  bairro: string;
  endereco: string;
  entrega: string;
  ano: number;
  fase: string;
  modalidade: string;
  mod: 'direto' | 'bancario' | 'ambos' | string;
  ri: string | null;
  dorms: number[];
  vagas: number[];
  area: string;
  areaMin: number;
  areaMax: number;
  apto: string;
  total: number;
  entrada: number;
  entradaNota?: string;
  chaves: Valor | null;
  parcelas: string[];
  saldo: Valor | null;
  parcela: number | null;
  renda: number;
  rendaFormula?: string;
  atualizado: string;
  atualizadoTipo: 'tabela' | 'recebimento' | string;
  metros: string | null;
  titulo: string;
  texto: string | null;
  lazer: string[];
  img: { capa: Img; thumb: Img; hero: Img; renders: Img[]; mapa?: Img | null };
  credito?: { construtora: string; fonte: string } | null;
  lat: number | null;
  lng: number | null;
  precisao: string | null;
  unidades: Unidade[];
  publicar: boolean;
  revisar?: string | null;
  conferencia?: string;
};

const TODOS = (data as unknown as { itens: Lancamento[] }).itens;
/** Só os lançamentos com leitura conferida. Ordem: entrega mais próxima, depois menor entrada. */
// 10/11/2026 (Samuel, lei 4.591/64 art. 32 §3º): anúncio de lançamento só com o número do R.I.; sem R.I. não aparece.
export const LANCS: Lancamento[] = TODOS.filter((l) => l.publicar && !!l.ri).sort((a, b) => a.ano - b.ano || a.entrada - b.entrada);
export const LANC_GERADO_EM: string = (data as unknown as { geradoEm: string }).geradoEm;
export const LANC_METODO = (data as unknown as { metodo: Record<string, string> }).metodo;

export const lancPorSlug = (slug: string | undefined): Lancamento | undefined => LANCS.find((l) => l.slug === slug);
export const urlLanc = (l: Pick<Lancamento, 'slug'>) => `/lancamentos/${l.slug}`;

const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** R$ com centavos só quando existem (tabela de construtora costuma ter centavos). */
export const brl = (v: number | null | undefined) => {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return `R$ ${Math.abs(v - Math.round(v)) > 0.004 ? nf2.format(v) : nf0.format(Math.round(v))}`;
};
export const brl0 = (v: number) => `R$ ${nf0.format(Math.round(v))}`;
export const m2 = (v: number | null | undefined) => (v ? `${nf2.format(v).replace(/,00$/, '')} m²` : '—');

export const metrosTexto = (l: Pick<Lancamento, 'metros'>) =>
  l.metros === 'FRENTE MAR' ? 'Frente mar' : l.metros ? `${l.metros} metros do mar` : null;

export const dormsTexto = (d: number[]) => {
  const s = [...new Set(d)].sort((a, b) => a - b);
  if (!s.length) return '';
  const lista = s.length > 1 ? `${s.slice(0, -1).join(', ')} e ${s.at(-1)}` : String(s[0]);
  return `${lista} ${s.length === 1 && s[0] === 1 ? 'quarto' : 'quartos'}`;
};
export const vagasTexto = (v: number[]) => {
  const s = [...new Set(v)].filter((x) => x > 0).sort((a, b) => a - b);
  if (!s.length) return '';
  return `${s.join(' ou ')} ${s.length === 1 && s[0] === 1 ? 'vaga' : 'vagas'}`;
};

/** Data "dd/mm/aaaa" → texto da fonte do dado. */
export const rotuloAtualizado = (l: Pick<Lancamento, 'atualizado' | 'atualizadoTipo'>) =>
  l.atualizadoTipo === 'tabela' ? `Tabela da construtora de ${l.atualizado}` : `Tabela recebida em ${l.atualizado}`;

/** Financiamento em palavras curtas. */
const MESES_LANC: Record<string, string> = { JAN: 'janeiro', FEV: 'fevereiro', MAR: 'março', ABR: 'abril', MAI: 'maio', JUN: 'junho', JUL: 'julho', AGO: 'agosto', SET: 'setembro', OUT: 'outubro', NOV: 'novembro', DEZ: 'dezembro' };
/** "SET/2028" → "setembro de 2028"; "2027" → "2027". */
export const entregaExtenso = (e: string) => {
  const m = /^([A-Za-z]{3})\/(\d{4})$/.exec(e.trim());
  return m ? `${MESES_LANC[m[1].toUpperCase()] ?? m[1].toLowerCase()} de ${m[2]}` : e.toLowerCase();
};

/** "MAR/2028" → "março/2028"; "2027" → "2027"; "IMEDIATA" → "imediata" (cartão da home, 10/11/2026). */
export const entregaMesAno = (l: Pick<Lancamento, 'entrega'>) => {
  const m = /^([A-Za-z]{3})\/(\d{4})$/.exec(l.entrega.trim());
  return m ? `${MESES_LANC[m[1].toUpperCase()] ?? m[1].toLowerCase()}/${m[2]}` : l.entrega.toLowerCase();
};

const listaE =(xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}` : xs[0] ?? '');

/**
 * Texto de venda do lançamento (Samuel 10/11/2026: "tem que ser persuasivo, dizendo que é investimento; preço já está nos cards").
 * Sem preço nem número da tabela (estão no quadro de condições). Só fatos do cadastro + o porquê de comprar na planta.
 */
export function textoVenda(l: Lancamento): string[] {
  const pronto = l.fase === 'Pronto para morar';
  const mar = l.metros === 'FRENTE MAR' ? ', de frente para o mar' : l.metros ? `, a cerca de ${l.metros} metros da praia` : '';
  const area = l.areaMin === l.areaMax ? `${l.areaMin.toLocaleString('pt-BR')} m²` : `${l.areaMin.toLocaleString('pt-BR')} a ${l.areaMax.toLocaleString('pt-BR')} m²`;
  const vagas = vagasTexto(l.vagas);
  const destaques = l.lazer.slice(0, 5).map((x) => x.charAt(0).toLowerCase() + x.slice(1));
  const p1 = pronto
    ? `O ${l.nome} fica ${noBairro(l.bairro)}, em Praia Grande${mar}, e já está pronto para morar. Construtora: ${l.construtora}.`
    : `O ${l.nome} está em obras ${noBairro(l.bairro)}, em Praia Grande${mar}. Construtora: ${l.construtora}. Entrega prevista: ${entregaExtenso(l.entrega)}.`;
  const p2 = `Apartamentos de ${dormsTexto(l.dorms)}, com ${area}${vagas ? ` e ${vagas}` : ''}.` + (destaques.length ? ` Tem ${listaE(destaques)}.` : '');
  const pagamento = pronto
    ? (l.mod === 'direto' ? 'Você paga direto à construtora.' : l.mod === 'ambos' ? 'Você paga direto à construtora ou financia no banco.' : 'O que faltar, você financia no banco.')
    : l.mod === 'direto'
    ? 'Entrada e parcelas direto com a construtora, durante a obra.'
    : l.mod === 'ambos'
      ? 'Você paga direto à construtora ou financia no banco, o que ficar melhor para você.'
      : 'Você divide a entrada durante a obra e financia o resto no banco quando o prédio ficar pronto.';
  const p3 = pronto
    ? `Você compra um imóvel novo sem esperar a obra. ${pagamento} Praia Grande tem procura por aluguel o ano inteiro.`
    : `Comprar na planta costuma custar menos, e o imóvel pode valorizar até a entrega. ${pagamento}`;
  const p4 = `Registro do prédio no cartório: ${riTexto(l.ri)}. Antes de fechar, eu confiro com você a tabela e o histórico da construtora.`;
  return [p1, p2, p3, p4];
}

/** R.I. sempre com o prefixo "R.I." (a tabela às vezes traz só o número). */
export const riTexto = (ri: string | null | undefined) => (ri ? `R.I. ${ri.replace(/^R\.?I\.?\s*/i, '')}` : '');
/** R.I. explicado para o cliente (release 1, 27/11/2026): "Registro de incorporação 250.768". riTexto fica para FAQ/schema. */
export const riVisivel = (ri: string | null | undefined) => (ri ? `Registro de incorporação ${ri.replace(/^R\.?I\.?\s*/i, '')}` : '');
export const AVISO_CONDICOES = '*Consulte condições e taxas.';

export const modTexto = (mod: string) => (mod === 'direto' ? 'Direto com a construtora' : mod === 'ambos' ? 'Direto ou no banco' : 'Financiado no banco');

/** Renda necessária (estimativa) de uma unidade: mesma regra do card (lanc_calc). */
export function rendaUnidade(u: Unidade, mod: string): number {
  const mensal = u.mensais?.valor ?? 0;
  const direto = ehDireto({ mod, saldo: u.saldo ? { valor: u.saldo.valor, tipo: u.saldo.tipo } : null });
  const parcela = direto ? mensal : parcelaBanco(u.saldo?.valor ?? 0);
  return arredondarRenda(rendaNecessaria(parcela));
}

export const precoM2Ref = (l: Lancamento) => {
  const u = l.unidades.find((x) => x.apto === l.apto);
  return precoM2(l.total, u?.area ?? l.areaMin);
};

/** Unidades disponíveis ordenadas por preço (as sem preço lido não aparecem). */
export const unidadesOrdenadas = (l: Lancamento) =>
  l.unidades.filter((u) => typeof u.preco === 'number' && u.preco > 0).sort((a, b) => (a.preco as number) - (b.preco as number));

/** Outros lançamentos: mesmo bairro primeiro, depois entrega mais próxima. */
export function relacionados(l: Lancamento, n = 3): Lancamento[] {
  return LANCS.filter((x) => x.slug !== l.slug)
    .map((x) => ({ x, s: (x.bairro === l.bairro ? 0 : 10) + Math.abs(x.ano - l.ano) }))
    .sort((a, b) => a.s - b.s)
    .slice(0, n)
    .map((o) => o.x);
}

// ---------------------------------------------------------------- WhatsApp
const NUMERO = MARCA.whatsappPadrao;
export const zap = (msg: string) => `https://wa.me/${NUMERO}?text=${encodeURIComponent(msg)}`;
export const MSG_LANC_GERAL = 'Olá, Samuel! Vi os lançamentos no site e quero ajuda para escolher um apartamento em Praia Grande.';
/** Mensagem de WhatsApp, curta. Em LANÇAMENTO o apto pode ser citado (regra do Samuel, 20/11/2026); sem apto, cita o tamanho ou a entrada. */
export const msgLanc = (l: Lancamento, alvo?: string | Pick<Tipologia, 'rotulo'>) =>
  `Olá, Samuel! Vi o ${l.nome} no site` +
  (typeof alvo === 'string' ? ` e quero saber do apto ${alvo}.` : alvo ? ` e quero saber do apartamento de ${alvo.rotulo}.` : ` e quero saber as condições (entrada a partir de ${brl(l.entrada)}).`) + ` Página: laupp.com.br${urlLanc(l)}`;

// ---------------------------------------------------------------- tipologias (resumo por tipo de unidade)
export type Tipologia = {
  chave: string;
  dorms: number | null;
  vagas: number | null;
  areaMin: number | null;
  areaMax: number | null;
  qtd: number;
  /** Menor preço da tipologia (a unidade em si não é identificada). */
  preco: number;
  entrada: number | null;
  mensais: { n: number; valor: number } | null;
  renda: number;
  rotulo: string;
};

/** Agrupa as unidades da tabela por dormitórios + vagas + área (arredondada ao m²). Resumo; a lista de unidades com número fica na ficha. */
export function tipologias(l: Lancamento): Tipologia[] {
  const grupos = new Map<string, Unidade[]>();
  for (const u of unidadesOrdenadas(l)) {
    const k = `${u.dorms ?? 'x'}|${u.vagas ?? 'x'}|${u.area ? Math.round(u.area) : 'x'}`;
    grupos.set(k, [...(grupos.get(k) ?? []), u]);
  }
  const lista = [...grupos.entries()].map(([chave, us]): Tipologia => {
    const ref = us[0]; // já ordenadas por preço: a mais em conta
    const areas = us.map((u) => u.area).filter((a): a is number => typeof a === 'number' && a > 0);
    const areaMin = areas.length ? Math.min(...areas) : null;
    const areaMax = areas.length ? Math.max(...areas) : null;
    const partes = [
      ref.dorms ? `${ref.dorms} ${ref.dorms === 1 ? 'quarto' : 'quartos'}` : '',
      areaMin ? (areaMax && areaMax !== areaMin ? `${m2(areaMin).replace(' m²', '')} a ${m2(areaMax)}` : m2(areaMin)) : '',
      ref.vagas ? `${ref.vagas} ${ref.vagas === 1 ? 'vaga' : 'vagas'}` : '',
    ].filter(Boolean);
    return {
      chave, dorms: ref.dorms ?? null, vagas: ref.vagas ?? null, areaMin, areaMax, qtd: us.length,
      preco: ref.preco as number, entrada: ref.entrada ?? null, mensais: ref.mensais ?? null,
      renda: rendaUnidade(ref, l.mod), rotulo: partes.join(', ') || 'tamanho único',
    };
  });
  return lista.sort((a, b) => (a.dorms ?? 99) - (b.dorms ?? 99) || (a.areaMin ?? 0) - (b.areaMin ?? 0));
}

// ---------------------------------------------------------------- dados compactos para o navegador
export type LancCliente = {
  slug: string; nome: string; bairro: string; url: string; thumb: string; thumbAlt: string;
  total: number; entrada: number; parcela: number | null; renda: number; mod: string;
  saldo: { valor: number; tipo: string } | null; ano: number; entrega: string; fase: string;
  areaMin: number; areaMax: number; dorms: number[]; vagas: number[];
  lat: number | null; lng: number | null; aprox: boolean; atualizado: string;
  chaves: number | null; parcelas: string[]; precoM2: number | null; ri: string | null; frenteMar: boolean;
};

export const paraCliente = (l: Lancamento): LancCliente => ({
  slug: l.slug, nome: l.nome, bairro: l.bairro, url: urlLanc(l), thumb: l.img.thumb.src, thumbAlt: l.img.thumb.alt ?? '',
  total: l.total, entrada: l.entrada, parcela: l.parcela, renda: l.renda, mod: l.mod,
  saldo: l.saldo ? { valor: l.saldo.valor, tipo: l.saldo.tipo ?? '' } : null, ano: l.ano, entrega: l.entrega, fase: l.fase,
  areaMin: l.areaMin, areaMax: l.areaMax, dorms: l.dorms, vagas: l.vagas,
  lat: l.lat, lng: l.lng, aprox: !l.precisao || l.precisao === 'bairro' || l.precisao === 'rua', atualizado: l.atualizado,
  chaves: l.chaves?.valor ?? null, parcelas: l.parcelas, precoM2: precoM2Ref(l), ri: l.ri, frenteMar: l.metros === 'FRENTE MAR',
});

/** JSON seguro para <script type="application/json"> (não é script executável: a CSP não bloqueia). */
export const jsonSeguro = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
