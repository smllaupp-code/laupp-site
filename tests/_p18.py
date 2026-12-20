import os
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app')

def rw(p, pares):
    s = open(p, encoding='utf8').read()
    for a, b in pares:
        assert a in s, (p, a[:70])
        s = s.replace(a, b, 1)
    open(p, 'w', encoding='utf8').write(s)

rw('tests/unidade.test.mjs', [("test('prédios: 30, só nome e bairro (sem rua/número) e casamento pelo nome', () => {\n  assert.equal(predMod.PREDIOS.length, 30);",
                               "test('prédios: 30 do site antigo + 3 hotsites, só nome e bairro (sem rua/número) e casamento pelo nome', () => {\n  assert.equal(predMod.PREDIOS.length, 33);\n  assert.equal(predMod.PREDIOS.filter((p) => p.hotsite).length, 3);")])

# ---------------- coleção do blog: tags e capa opcionais (estrutura pronta para posts novos)
rw('src/content.config.ts', [("    relacionados: z.array(z.string()).default([]),\n  }),", "    relacionados: z.array(z.string()).default([]),\n    /** Tags (opcional; sem elas o site deriva das palavras do título e dos bairros citados). */\n    tags: z.array(z.string()).default([]),\n    /** Capa própria em /public (opcional; sem ela usa a imagem da seção). */\n    capa: z.string().optional(),\n  }),")])

# ---------------- utilidades do blog (pilar/cluster, tempo de leitura, tags, relacionados automáticos)
open('src/lib/blog.ts', 'w', encoding='utf8').write('''// Blog (onda 3): tempo de leitura, tags, bairros e prédios citados (pilar/cluster) e relacionados automáticos.
import { BAIRROS_FIXOS } from './bairros';
import { PREDIOS, citaPredio } from './predios';
import { semAcento, slugificar } from './formatar';

export interface PostBlog {
  id: string;
  body?: string;
  data: { titulo: string; secao: string; tags: string[]; relacionados: string[]; atualizado: Date };
}

export const minutosLeitura = (corpo: string | undefined): number => Math.max(2, Math.round((corpo ?? '').split(/\\s+/).filter(Boolean).length / 200));

const TEMAS: [string, RegExp][] = [
  ['ITBI', /\\bitbi\\b/i], ['FGTS', /\\bfgts\\b/i], ['Financiamento', /financ/i], ['Documentos', /document|certid|escritura|registro/i],
  ['Condomínio', /condom/i], ['Investimento', /invest|temporada|aluguel/i], ['Frente mar', /frente (ao|para o)? ?mar|quadra do mar/i],
  ['Vistoria', /vistoria/i], ['Negociação', /proposta|sinal|arras|negoci|preço/i], ['Praia Grande', /praia grande/i],
];

const normal = (s: string): string => ` ${semAcento(s).toLowerCase()} `;

export function bairrosCitados(texto: string): { slug: string; nome: string }[] {
  const t = normal(texto);
  return BAIRROS_FIXOS.filter((b) => t.includes(` ${semAcento(b.nome).toLowerCase()} `) || t.includes(` ${semAcento(b.nome).toLowerCase()},`) || t.includes(` ${semAcento(b.nome).toLowerCase()}.`)).map((b) => ({ slug: b.slug, nome: b.nome }));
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
''')

# ---------------- Article mais completo
rw('src/lib/seo.ts', [
    ("export function schemaArtigo(a: { titulo: string; descricao: string; url: string; publicado: Date; atualizado: Date; secao: string }): Record<string, unknown> {",
     "export function schemaArtigo(a: { titulo: string; descricao: string; url: string; publicado: Date; atualizado: Date; secao: string; imagem?: string; tags?: string[]; palavras?: number; minutos?: number }): Record<string, unknown> {"),
    ("    image: OG_MARCA,\n    author: { '@type': 'Person', '@id'", "    '@id': `${a.url}#artigo`,\n    image: a.imagem ?? OG_MARCA,\n    ...(a.tags?.length ? { keywords: a.tags.join(', ') } : {}),\n    ...(a.palavras ? { wordCount: a.palavras } : {}),\n    ...(a.minutos ? { timeRequired: `PT${a.minutos}M` } : {}),\n    isPartOf: { '@id': `${ORIGEM_CANONICA}/#site` },\n    author: { '@type': 'Person', '@id'"),
])

# ---------------- post: capa, tempo de leitura, sumário, tags, relacionados automáticos, links para bairros/prédios
p = 'src/pages/blog/[slug].astro'
s = open(p, encoding='utf8').read()
rw(p, [
    ("import { ORIGEM_CANONICA, schemaArtigo, schemaFaq, schemaTrilha } from '../../lib/seo';", "import { ORIGEM_CANONICA, schemaArtigo, schemaFaq, schemaTrilha } from '../../lib/seo';\nimport { IMAGEM_BLOG } from '../../lib/curadoria';\nimport { bairrosCitados, minutosLeitura, prediosCitados, relacionadosAuto, slugTag, tagsDoPost } from '../../lib/blog';"),
    ("const { Content } = await render(post);", "const { Content, headings } = await render(post);"),
    ("const relacionados = d.relacionados.map((s) => todos.find((p) => p.id === s)).filter((p) => !!p);",
     "const relacionados = relacionadosAuto(post, todos, 4);\nconst tags = tagsDoPost(post);\nconst minutos = minutosLeitura(post.body);\nconst palavras = (post.body ?? '').split(/\\s+/).filter(Boolean).length;\nconst capa = d.capa ?? IMAGEM_BLOG[d.secao]?.src;\nconst sumario = headings.filter((h) => h.depth === 2);\nconst bairrosDoPost = bairrosCitados(`${d.titulo} ${post.body ?? ''}`).slice(0, 4);\nconst prediosDoPost = prediosCitados(`${d.titulo} ${post.body ?? ''}`).slice(0, 4);"),
    ("  schemaArtigo({ titulo: d.titulo, descricao: d.descricao, url, publicado: d.publicado, atualizado: d.atualizado, secao: d.secao }),",
     "  schemaArtigo({ titulo: d.titulo, descricao: d.descricao, url, publicado: d.publicado, atualizado: d.atualizado, secao: d.secao, imagem: capa ? `${ORIGEM_CANONICA}${capa}` : undefined, tags, palavras, minutos }),"),
    ("<Base titulo={d.tituloSeo} descricao={d.descricao} canonico={`/blog/${post.id}`} tipoOg=\"article\" esquemas={esquemas} ativo=\"blog\">",
     "<Base titulo={d.tituloSeo} descricao={d.descricao} canonico={`/blog/${post.id}`} tipoOg=\"article\" esquemas={esquemas} ativo=\"blog\" imagem={capa ? `${ORIGEM_CANONICA}${capa}` : undefined}>"),
    ("        <span>Atualizado em <time datetime={d.atualizado.toISOString().slice(0, 10)}>{dataBr(d.atualizado)}</time></span>",
     "        <span>Publicado em <time datetime={d.publicado.toISOString().slice(0, 10)}>{dataBr(d.publicado)}</time> · atualizado em <time datetime={d.atualizado.toISOString().slice(0, 10)}>{dataBr(d.atualizado)}</time> · {minutos} min de leitura</span>"),
    ("    <aside class=\"post-resumo\" aria-labelledby=\"resumo-titulo\">",
     """    {capa && <img class="post-capa" src={capa} alt="" width="800" height="450" fetchpriority="high" decoding="async" />}
    {tags.length > 0 && <ul class="post-tags" aria-label="Tags">{tags.map((t) => <li><a href={`/blog?tag=${slugTag(t)}`}>{t}</a></li>)}</ul>}

    {sumario.length >= 3 && (
      <nav class="post-sumario" aria-labelledby="sumario-titulo">
        <h2 id="sumario-titulo">Neste guia</h2>
        <ol>{sumario.map((h) => <li><a href={`#${h.slug}`}>{h.text}</a></li>)}</ol>
      </nav>
    )}

    <aside class="post-resumo" aria-labelledby="resumo-titulo">"""),
    ("    {relacionados.length > 0 && (\n      <nav class=\"post-relacionados\" aria-labelledby=\"leia-titulo\">",
     """    {(bairrosDoPost.length > 0 || prediosDoPost.length > 0) && (
      <nav class="post-cluster" aria-labelledby="cluster-titulo">
        <h2 id="cluster-titulo">Imóveis e prédios citados neste guia</h2>
        <ul>
          {bairrosDoPost.map((b) => <li><a href={`/bairro/${b.slug}`}>Imóveis no bairro {b.nome}</a></li>)}
          {prediosDoPost.map((p) => <li><a href={`/predio/${p.slug}`}>{p.nome}</a></li>)}
        </ul>
      </nav>
    )}

    {relacionados.length > 0 && (
      <nav class="post-relacionados" aria-labelledby="leia-titulo">"""),
])
s = open(p, encoding='utf8').read()
s = s.replace("<li><a href={`/blog/${p!.id}`}>{p!.data.titulo}</a></li>", "<li><a href={`/blog/${p.id}`}>{p.data.titulo}</a></li>")
open(p, 'w', encoding='utf8').write(s)

# ---------------- índice do blog: filtro por tag
p = 'src/pages/blog/index.astro'
rw(p, [
    ("const lista = posts.filter((p) => (!secaoSel || p.data.secao === secaoSel) && (!q || norm(`${p.data.titulo} ${p.data.descricao}`).includes(norm(q))));",
     "const tagSel = (Astro.url.searchParams.get('tag') ?? '').slice(0, 40);\nconst lista = posts.filter((p) => (!secaoSel || p.data.secao === secaoSel) && (!tagSel || tagsDoPost(p).some((t) => slugTag(t) === tagSel)) && (!q || norm(`${p.data.titulo} ${p.data.descricao}`).includes(norm(q))));\nconst todasTags = [...new Map(posts.flatMap((p) => tagsDoPost(p)).map((t) => [slugTag(t), t])).entries()].slice(0, 24);"),
    ("import { paginar } from '../../lib/filtros';", "import { paginar } from '../../lib/filtros';\nimport { slugTag, tagsDoPost } from '../../lib/blog';"),
    ("        <div>\n          <h3>Categorias</h3>", "        <div>\n          <h3>Tags</h3>\n          <ul class=\"post-tags\">{todasTags.map(([s, t]) => <li><a href={`/blog?tag=${s}`} aria-current={tagSel === s ? 'page' : undefined}>{t}</a></li>)}</ul>\n        </div>\n        <div>\n          <h3>Categorias</h3>"),
])
print('ok')
