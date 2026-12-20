import os, json, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

# ---------------- 3 hotsites reais (prédios com imóvel publicado hoje; lazer = características que constam na Vitrine)
p = 'lib/predios.json'
d = json.load(open(p, encoding='utf8'))
novos = [
    {'slug': 'edificio-iris-vila-balnearia', 'nome': 'Edifício Iris', 'bairro': 'vila-balnearia', 'termos': ['edificio iris'], 'antigos': [], 'impressoes16m': 0,
     'fatos': ['Prédio com lazer completo: piscina adulto e infantil, academia, sauna, salão de festas, salão de jogos e playground (características da ficha do imóvel publicado).', 'Elevador e zelador.'],
     'hotsite': {'codigos': [1067], 'campanha': 'hotsite-edificio-iris', 'noindex': False}},
    {'slug': 'edificio-maragoggi-aviacao', 'nome': 'Edifício Maragoggi', 'bairro': 'aviacao', 'termos': ['edificio maragoggi', 'maragoggi'], 'antigos': [], 'impressoes16m': 0,
     'fatos': ['Prédio com lazer completo: piscina adulto e infantil, academia, sauna, churrasqueira, espaço gourmet, salão de festas, salão de jogos e playground (características da ficha do imóvel publicado).', 'Elevador e zelador.'],
     'hotsite': {'codigos': [1061], 'campanha': 'hotsite-edificio-maragoggi', 'noindex': False}},
    {'slug': 'residencial-elizena-canto-do-forte', 'nome': 'Residencial Elizena', 'bairro': 'canto-do-forte', 'termos': ['residencial elizena', 'elizena'], 'antigos': [], 'impressoes16m': 0,
     'fatos': ['Prédio com lazer completo: piscina adulto e infantil, academia, sauna, churrasqueira, espaço gourmet, salão de festas, salão de jogos e playground (características da ficha do imóvel publicado).', 'Elevador e zelador.'],
     'hotsite': {'codigos': [1064], 'campanha': 'hotsite-residencial-elizena', 'noindex': False}},
]
ja = {x['slug'] for x in d}
d += [n for n in novos if n['slug'] not in ja]
json.dump(d, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=2)

s = open('lib/predios.ts', encoding='utf8').read()
s = s.replace("  lancamento?: boolean;\n}", "  lancamento?: boolean;\n  /** ESPAÇO HOTSITE (v5): landing do prédio com capa, galeria, lazer, imóveis (códigos), mapa do bairro, FAQ e lead.\n   *  `campanha` vira a origem do lead (utm_campaign); `noindex` para hotsite só de campanha. */\n  hotsite?: { codigos: number[]; campanha?: string; noindex?: boolean };\n}", 1)
open('lib/predios.ts', 'w', encoding='utf8').write(s)

# ---------------- página do prédio vira hotsite quando houver `hotsite`
p = 'pages/predio/[slug].astro'
s = open(p, encoding='utf8').read()
s = s.replace("const doPredio: ImovelCard[] = portal ? imoveisDoPredio(portal.imoveis, predio, slugBairro) : [];",
 "const doPredio: ImovelCard[] = portal\n  ? predio.hotsite\n    ? portal.imoveis.filter((i) => predio.hotsite!.codigos.includes(i.codigo))\n    : imoveisDoPredio(portal.imoveis, predio, slugBairro)\n  : [];\n// Hotsite: capa e galeria com as fotos dos imóveis do prédio (API Vitrine), lazer = características do grupo lazer/condomínio.\nconst fotosHotsite = predio.hotsite ? doPredio.flatMap((i) => i.fotos ?? (i.foto ? [i.foto] : [])).slice(0, 9) : [];\nconst lazerHotsite = predio.hotsite ? [...new Set(doPredio.flatMap((i) => i.carac ?? []))].map((k) => CATALOGO_CARACS.find((c) => c.chave === k)).filter((c) => !!c && (c.grupo === 'lazer' || c.grupo === 'condominio')).map((c) => c!.rotulo) : [];", 1)
s = s.replace("import { MARCA } from '../../lib/config';", "import { MARCA } from '../../lib/config';\nimport MapaBairro from '../../components/MapaBairro.astro';\nimport { CATALOGO_CARACS } from '../../lib/vitrine';\nimport { imagemLargura } from '../../lib/apoio';", 1)
s = s.replace("<Base titulo={titulo} descricao={desc160} canonico={`/predio/${predio.slug}`} esquemas={esquemas} ativo=\"bairros\">",
 """<Base titulo={titulo} descricao={desc160} canonico={`/predio/${predio.slug}`} esquemas={esquemas} ativo="bairros" noindex={predio.hotsite?.noindex === true} imagem={fotosHotsite[0] ? imagemLargura(fotosHotsite[0], 1200, 630) : undefined}>
  {predio.hotsite && fotosHotsite.length > 0 && (
    <section class="hotsite-capa" aria-label={`Fotos do ${predio.nome}`}>
      <img src={imagemLargura(fotosHotsite[0], 1920, 760)} srcset={`${imagemLargura(fotosHotsite[0], 960, 520)} 960w, ${imagemLargura(fotosHotsite[0], 1920, 760)} 1920w`} sizes="100vw" width="1920" height="760" alt={`${predio.nome} ${no}, Praia Grande`} fetchpriority="high" />
      <div class="hotsite-capa-txt conteiner">
        <p class="hotsite-selo">Hotsite do prédio</p>
        <p class="hotsite-nome">{predio.nome}</p>
        <p>{nomeBairro} · Praia Grande/SP</p>
        <a class="btn btn-ouro" href="#contato">Quero saber das unidades</a>
      </div>
    </section>
  )}""", 1)
s = s.replace("""    {predio.fatos && predio.fatos.length > 0 && (""", """    {predio.hotsite && lazerHotsite.length > 0 && (
      <section aria-labelledby="lazer-titulo" class="hotsite-lazer">
        <h2 id="lazer-titulo">Lazer e estrutura do {predio.nome}</h2>
        <ul class="caracs">{lazerHotsite.map((l) => <li>{l}</li>)}</ul>
      </section>
    )}

    {predio.hotsite && fotosHotsite.length > 1 && (
      <section aria-labelledby="galeria-titulo" class="hotsite-galeria">
        <h2 id="galeria-titulo">Galeria</h2>
        <ul>
          {fotosHotsite.slice(1).map((f, n) => (
            <li><img src={imagemLargura(f, 640, 480)} srcset={`${imagemLargura(f, 400, 300)} 400w, ${imagemLargura(f, 640, 480)} 640w`} sizes="(max-width: 720px) 50vw, 25vw" width="640" height="480" alt={`${predio.nome}: foto ${n + 2}`} loading="lazy" decoding="async" /></li>
          ))}
        </ul>
      </section>
    )}

    {predio.fatos && predio.fatos.length > 0 && (""", 1)
s = s.replace("""    {bairro && (
      <section aria-labelledby="bairro-titulo">""", """    {predio.hotsite && (
      <section aria-labelledby="mapa-titulo">
        <h2 id="mapa-titulo">Onde fica (bairro)</h2>
        <MapaBairro bairro={nomeBairro} />
      </section>
    )}

    {predio.hotsite && doPredio.length > 0 && (
      <section aria-labelledby="lead-hotsite" class="hotsite-lead" id="contato">
        <h2 id="lead-hotsite">Quer visitar ou saber de outras unidades do {predio.nome}?</h2>
        <FormLead contexto={`hotsite:${predio.slug}`} mensagem={`Olá, Samuel! Vi o hotsite do ${predio.nome} (${nomeBairro}) e quero saber das unidades.`} botao="Quero ser atendido" />
      </section>
    )}

    {bairro && (
      <section aria-labelledby="bairro-titulo">""", 1)
open(p, 'w', encoding='utf8').write(s)

# /hotsite/{slug} → 301 para /predio/{slug} (um template só)
os.makedirs('pages/hotsite', exist_ok=True)
open('pages/hotsite/[slug].astro', 'w', encoding='utf8').write('''---
// /hotsite/{slug}: o espaço hotsite é a própria página do prédio (um template só). Mantém a UTM da campanha.
import { predioPorSlug } from '../../lib/predios';
const p = predioPorSlug(Astro.params.slug ?? '');
if (!p) return Astro.rewrite('/404');
return Astro.redirect(`/predio/${p.slug}${Astro.url.search}`, 301);
---
''')
print('ok')
