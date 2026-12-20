import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

def rw(p, pares):
    s = open(p, encoding='utf8').read()
    for a, b in pares:
        assert a in s, (p, a[:60])
        s = s.replace(a, b, 1)
    open(p, 'w', encoding='utf8').write(s)

# ---------------- JSON-LD conectado por @id
rw('lib/seo.ts', [
    ("    '@type': 'WebSite',\n    name: MARCA.nome,", "    '@type': 'WebSite',\n    '@id': `${ORIGEM_CANONICA}/#site`,\n    publisher: { '@id': `${ORIGEM_CANONICA}/#imobiliaria` },\n    name: MARCA.nome,"),
    ("  if (!i.sobConsulta && typeof preco === 'number') oferta.price = preco;", "  if (!i.sobConsulta && typeof preco === 'number') {\n    oferta.price = preco;\n    oferta.priceSpecification = { '@type': 'UnitPriceSpecification', price: preco, priceCurrency: 'BRL', ...(i.venda ? {} : { unitCode: 'MON' }) };\n  }"),
    ("    ...(i.bairro ? { containedInPlace: { '@type': 'Place', name: `${i.bairro}, ${i.cidade ?? MARCA.cidade}` } } : {}),\n  };", "    ...(i.bairro ? { containedInPlace: { '@type': 'Place', '@id': `${ORIGEM_CANONICA}/bairro/${slugBairro(i.bairro)}#bairro`, name: `${i.bairro}, ${i.cidade ?? MARCA.cidade}` } } : {}),\n    '@id': `${url}#imovel`,\n  };"),
    ("    '@type': 'RealEstateListing',\n    name: i.titulo,", "    '@type': 'RealEstateListing',\n    '@id': `${url}#anuncio`,\n    provider: { '@id': `${ORIGEM_CANONICA}/#imobiliaria` },\n    author: { '@id': `${ORIGEM_CANONICA}/sobre#samuel` },\n    ...(i.atualizadoEm ? { dateModified: i.atualizadoEm } : {}),\n    name: i.titulo,"),
    ("    '@type': 'ApartmentComplex',\n    name: p.nome,", "    '@type': 'ApartmentComplex',\n    '@id': `${p.url}#predio`,\n    name: p.nome,"),
    ("    containedInPlace: { '@type': 'Place', name: `${p.bairro}, ${MARCA.cidade}` },\n  };\n}", "    containedInPlace: { '@type': 'Place', '@id': `${ORIGEM_CANONICA}/bairro/${slugBairro(p.bairro)}#bairro`, name: `${p.bairro}, ${MARCA.cidade}` },\n  };\n}\n\n/** Bairro como Place (com @id ligado aos imóveis e prédios), dados citáveis: quantos imóveis e preço médio do m² (só com 2+ vendas com área). */\nexport function schemaBairro(b: { nome: string; slug: string; total: number; m2Medio?: number }): Record<string, unknown> {\n  return {\n    '@context': 'https://schema.org',\n    '@type': 'Place',\n    '@id': `${ORIGEM_CANONICA}/bairro/${b.slug}#bairro`,\n    name: `${b.nome}, ${MARCA.cidade}`,\n    url: `${ORIGEM_CANONICA}/bairro/${b.slug}`,\n    containedInPlace: { '@type': 'City', name: MARCA.cidade, containedInPlace: { '@type': 'State', name: 'São Paulo' } },\n    additionalProperty: [\n      { '@type': 'PropertyValue', name: 'Imóveis publicados', value: b.total },\n      ...(b.m2Medio ? [{ '@type': 'PropertyValue', name: 'Preço médio do m² (anúncios à venda)', value: b.m2Medio, unitText: 'BRL/m²' }] : []),\n    ],\n  };\n}"),
])
s = open('lib/seo.ts', encoding='utf8').read()
if "import { slugBairro }" not in s:
    s = s.replace("import ", "import { slugBairro } from './bairros';\nimport ", 1)
open('lib/seo.ts', 'w', encoding='utf8').write(s)

# ---------------- bairro × tipo/negócio com N >= 1 (demais grupos 3+)
rw('lib/colecoes.ts', [
    ("export function colecoesDoBairro(doBairro: ImovelCard[], minimo = 3): { colecao: Colecao; total: number }[] {\n  const vazio = lerFiltros(new URLSearchParams());\n  return COLECOES.map((colecao) => ({ colecao, total: aplicarFiltros(doBairro, { ...vazio, ...colecao.filtro }).length })).filter((x) => x.total >= minimo);",
     "/** Mínimo para bairro × coleção indexar: tipo/negócio (apartamento, kitnet, aluguel) com 1+ imóvel; o resto com 3+. */\nexport const minimoNoBairro = (c: Colecao): number => (c.grupo === 'tipos' ? 1 : 3);\n\nexport function colecoesDoBairro(doBairro: ImovelCard[], minimo?: number): { colecao: Colecao; total: number }[] {\n  const vazio = lerFiltros(new URLSearchParams());\n  return COLECOES.map((colecao) => ({ colecao, total: aplicarFiltros(doBairro, { ...vazio, ...colecao.filtro }).length })).filter((x) => x.total >= (minimo ?? minimoNoBairro(x.colecao)));"),
])
rw('lib/sitemaps.ts', [("colecoesDoBairro(doBairro, 3)", "colecoesDoBairro(doBairro)")])
rw('pages/bairro/[slug]/[filtro].astro', [
    ("import { colecaoPorSlug } from '../../../lib/colecoes';", "import { colecaoPorSlug, minimoNoBairro } from '../../../lib/colecoes';"),
    ("noindexForcado={total < MINIMO_INDEXAVEL}", "noindexForcado={total < (colecao ? minimoNoBairro(colecao) : MINIMO_INDEXAVEL)}"),
])

# ---------------- OG 1200×630 na lista do bairro (capa do imóvel mais recente) + Place do bairro
rw('components/PaginaLista.astro', [
    ("  esquemasExtras?: Record<string, unknown>[];\n}", "  esquemasExtras?: Record<string, unknown>[];\n  /** Imagem de compartilhamento (1200×630). */\n  imagemOg?: string;\n}"),
    ("const { portal, bairroFixo, nomeBairroFixo, colecao, noindexForcado = false, esquemasExtras = [] } = Astro.props;", "const { portal, bairroFixo, nomeBairroFixo, colecao, noindexForcado = false, esquemasExtras = [], imagemOg } = Astro.props;"),
    ("  corretorGeral={corretorGeral}\n  ativo={f.negocio", "  corretorGeral={corretorGeral}\n  imagem={imagemOg ?? (bairroFixo && filtrados[0]?.foto ? imagemLargura(filtrados[0].foto, 1200, 630) : undefined)}\n  ativo={f.negocio"),
])
s = open('components/PaginaLista.astro', encoding='utf8').read()
s = s.replace("import { noBairro, plural, reais } from '../lib/formatar';", "import { noBairro, plural, reais } from '../lib/formatar';\nimport { imagemLargura } from '../lib/apoio';", 1)
open('components/PaginaLista.astro', 'w', encoding='utf8').write(s)

s = open('pages/bairro/[slug]/index.astro', encoding='utf8').read()
s = s.replace("import { schemaFaq } from '../../../lib/seo';", "import { schemaBairro, schemaFaq } from '../../../lib/seo';", 1)
s = s.replace("esquemasExtras={[schemaFaq(faq)]}", "esquemasExtras={[schemaFaq(faq), schemaBairro({ nome, slug, total: doBairro.length, m2Medio })]}", 1)
# preço médio do m² (venda com área) — dado citável
k = s.index('\n---\n', 4)
s = s[:k] + "\nconst vendasComArea = portal ? portal.imoveis.filter((i) => doBairro.some((d) => d.id === i.id) && i.venda && !i.sobConsulta && i.preco && i.areaPrivativa) : [];\nconst m2Medio = vendasComArea.length >= 2 ? Math.round(vendasComArea.reduce((t, i) => t + (i.preco as number) / (i.areaPrivativa as number), 0) / vendasComArea.length) : undefined;" + s[k:]
open('pages/bairro/[slug]/index.astro', 'w', encoding='utf8').write(s)
print('ok')
