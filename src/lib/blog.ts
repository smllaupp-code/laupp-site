// Blog (onda 3): tempo de leitura, tags, bairros e prédios citados (pilar/cluster) e relacionados automáticos.
import { BAIRROS_FIXOS } from './bairros';
import { PREDIOS, citaPredio } from './predios';
import { semAcento, slugificar } from './formatar';
import { IMAGEM_BLOG } from './curadoria';
import { imagemLargura } from './apoio';

/** Capa do post: foto real do imóvel (frontmatter `capa`) no tamanho pedido; sem ela, a imagem de reserva da seção. */
export function capaDoPost(
  d: { secao: string; titulo: string; capa?: string; capaAlt?: string },
  largura = 800,
  altura = 450,
): { src: string; alt: string; absoluta: boolean } | undefined {
  const base = d.capa ?? IMAGEM_BLOG[d.secao]?.src;
  if (!base) return undefined;
  const alt = d.capa ? (d.capaAlt ?? `Foto do guia: ${d.titulo}`) : (IMAGEM_BLOG[d.secao]?.alt ?? `Foto do guia: ${d.titulo}`);
  return { src: imagemLargura(base, largura, altura), alt, absoluta: /^https?:\/\//.test(base) };
}

export interface PostBlog {
  id: string;
  body?: string;
  data: { titulo: string; secao: string; tags: string[]; relacionados: string[]; atualizado: Date };
}

export const minutosLeitura = (corpo: string | undefined): number => Math.max(2, Math.round((corpo ?? '').split(/\s+/).filter(Boolean).length / 200));

const TEMAS: [string, RegExp][] = [
  ['ITBI', /\bitbi\b/i], ['FGTS', /\bfgts\b/i], ['Financiamento', /financ/i], ['Documentos', /document|certid|escritura|registro/i],
  ['Condomínio', /condom/i], ['Investimento', /invest|temporada|aluguel/i], ['Frente mar', /frente (ao|para o)? ?mar|quadra do mar/i],
  ['Vistoria', /vistoria/i], ['Negociação', /proposta|sinal|arras|negoci|preço/i], ['Praia Grande', /praia grande/i],
];

const normal = (s: string): string => ` ${semAcento(s).toLowerCase()} `;

export function bairrosCitados(texto: string): { slug: string; nome: string }[] {
  const t = normal(texto);
  // Nomes que também são palavras comuns ("real", "flórida") só contam com o prefixo do bairro.
  const AMBIGUOS: Record<string, string> = { real: 'jardim real', florida: 'jardim florida' };
  return BAIRROS_FIXOS.filter((b) => { const n = semAcento(b.nome).toLowerCase(); return !AMBIGUOS[n] || t.includes(` ${AMBIGUOS[n]} `); }).filter((b) => t.includes(` ${semAcento(b.nome).toLowerCase()} `) || t.includes(` ${semAcento(b.nome).toLowerCase()},`) || t.includes(` ${semAcento(b.nome).toLowerCase()}.`)).map((b) => ({ slug: b.slug, nome: b.nome }));
}

export function prediosCitados(texto: string): { slug: string; nome: string }[] {
  return PREDIOS.filter((p) => citaPredio(texto, p)).map((p) => ({ slug: p.slug, nome: p.nome }));
}

export function tagsDoPost(p: PostBlog): string[] {
  if (p.data.tags.length) return p.data.tags;
  const texto = `${p.data.titulo} ${p.body ?? ''}`;
  const t = TEMAS.filter(([, re]) => re.test(p.data.titulo) || (re.test(texto) && (texto.match(new RegExp(re.source, 'gi'))?.length ?? 0) >= 3)).map(([n]) => n);
  return [...new Set([p.data.secao, ...t, ...bairrosCitados(texto).slice(0, 3).map((b) => b.nome)])].slice(0, 6);
}

export const slugTag = (t: string): string => slugificar(t);

/** Relacionados: os escolhidos no arquivo; completa com os que dividem mais tags (mesma seção primeiro). */
export function relacionadosAuto(p: PostBlog, todos: PostBlog[], quantos = 3): PostBlog[] {
  const escolhidos = p.data.relacionados.map((s) => todos.find((x) => x.id === s)).filter((x): x is PostBlog => !!x);
  const minhas = new Set(tagsDoPost(p));
  const resto = todos
    .filter((x) => x.id !== p.id && !escolhidos.includes(x))
    .map((x) => ({ x, n: tagsDoPost(x).filter((t) => minhas.has(t)).length + (x.data.secao === p.data.secao ? 1 : 0) }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n || b.x.data.atualizado.getTime() - a.x.data.atualizado.getTime())
    .map((r) => r.x);
  return [...escolhidos, ...resto].slice(0, quantos);
}
