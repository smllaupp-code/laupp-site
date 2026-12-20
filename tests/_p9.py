import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

def corpo(p, novo, extra_import=None, extra_front=None):
    s = open(p, encoding='utf8').read()
    i = s.index('>\n', s.index('<Base')) + 2
    j = s.rindex('</Base>')
    s = s[:i] + novo + s[j:]
    if extra_import:
        s = s.replace("import Base from '../layouts/Base.astro';", "import Base from '../layouts/Base.astro';\n" + extra_import, 1)
    if extra_front:
        k = s.index('\n---\n', 4)
        s = s[:k] + '\n' + extra_front + s[k:]
    open(p, 'w', encoding='utf8').write(s)

# ---- SOBRE
s = open('pages/sobre.astro', encoding='utf8').read()
m = re.search(r'<figure class="sobre-foto">[\s\S]*?</figure>', s)
foto = m.group(0)
corpo('pages/sobre.astro', '''  <Migalha itens={[{ nome: 'Sobre' }]} />
  <article class="conteiner pagina-interna sobre-cp" aria-labelledby="sobre-titulo">
    <h2 class="titulo-centro" id="sobre-titulo">Conheça o corretor e a forma de trabalhar</h2>
    ''' + foto + '''
    <div class="sobre-texto">
      <p>
        Sou o Samuel Laupp, corretor de imóveis registrado no CRECI-SP sob o número {MARCA.creci}. Trabalho com imóveis em
        Praia Grande desde {MARCA.desde} ({anos} anos) e sou formado em Administração. Atendo pessoalmente cada cliente,
        sem central de atendimento: quem fala com você no WhatsApp é quem mostra o imóvel e acompanha a negociação.
      </p>
      <p>
        O foco são apartamentos frente mar e vista mar, de médio e alto padrão, nos bairros da orla. Também ajudo com
        financiamento, uso do FGTS e avaliação gratuita para quem quer vender. Cada anúncio tem fotos reais, ficha completa e
        preço atualizado; o endereço exato é passado no agendamento da visita, para proteger proprietários e moradores.
      </p>
      <p>Horário: {MARCA.horario}. Atendo no local do cliente e no imóvel, em Praia Grande/SP. Os <a href="/blog">guias do blog</a> são escritos e revisados por mim, com a fonte citada.</p>
    </div>
    <section class="bloco-video-wrap" aria-labelledby="video-titulo">
      <h2 class="sr-only" id="video-titulo">Vídeos</h2>
      <a class="bloco-video" href={MARCA.youtube} rel="noopener noreferrer" target="_blank">
        <p>Vídeos do Samuel no YouTube: tours de imóveis e dicas para comprar em Praia Grande.<br /><strong>Assistir no YouTube</strong></p>
      </a>
    </section>
    <section aria-labelledby="avaliacoes-titulo" id="avaliacoes" class="depoimentos-cp">
      <h2 class="titulo-centro" id="avaliacoes-titulo">O que nossos clientes têm a dizer</h2>
      <p class="nota-google"><strong>{MARCA.notaGoogle}</strong> de 5 · {MARCA.avaliacoesGoogle} avaliações no Perfil da Empresa no Google</p>
      <p class="botoes">
        <a class="btn btn-borda" href={MARCA.perfilGoogle} rel="noopener noreferrer" target="_blank">Ver avaliações no Google</a>
        <a class="btn btn-ouro" href={MARCA.avaliarGoogle} rel="noopener noreferrer" target="_blank">Avaliar no Google</a>
      </p>
    </section>
  </article>
''', "import Migalha from '../components/Migalha.astro';")

# ---- BLOG índice: 3 colunas + barra lateral
corpo('pages/blog/index.astro', '''  <Migalha itens={[{ nome: 'Blog' }]} />
  <div class="conteiner pagina-interna">
    <form class="blog-busca" action="/blog" method="get" role="search">
      <label class="sr-only" for="blog-q">Buscar por palavra-chave</label>
      <input id="blog-q" name="q" type="search" value={q} placeholder="Buscar por palavra-chave" maxlength="60" />
      <button type="submit">Buscar</button>
    </form>
    <div class="blog-cp">
      <div>
        {lista.length === 0 ? (
          <p class="fav-vazio">Nenhum guia encontrado. <a href="/blog">Ver todos</a></p>
        ) : (
          <ul class="blog-cp-grade">
            {pag.itens.map((p) => {
              const im = IMAGEM_BLOG[p.data.secao];
              const d = p.data.atualizado;
              return (
                <li>
                  <a class="blog-cp-card" href={`/blog/${p.id}`}>
                    <span class="blog-cp-foto">
                      {im && <img src={im.src} alt="" width="800" height="450" loading="lazy" decoding="async" />}
                      <span class="blog-cp-data"><b>{String(d.getUTCDate()).padStart(2, '0')}</b>{MESES[d.getUTCMonth()]}</span>
                    </span>
                    <strong>{p.data.titulo}</strong>
                    <small>{p.data.descricao}</small>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
        {pag.totalPaginas > 1 && (
          <nav aria-label="Páginas" class="paginas">
            <ul class="paginacao">
              {Array.from({ length: pag.totalPaginas }, (_, k) => k + 1).map((n) => (
                <li>{n === pag.pagina ? <span aria-current="page">{n}</span> : <a href={`/blog?${new URLSearchParams({ ...(q ? { q } : {}), ...(secaoSel ? { secao: secaoSel } : {}), ...(n > 1 ? { pagina: String(n) } : {}) }).toString()}`} aria-label={`Página ${n}`}>{n}</a>}</li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <aside class="blog-lateral" aria-label="Barra lateral do blog">
        <div class="abas-blog">
          <input type="radio" name="aba-blog" id="aba-dest" checked />
          <label for="aba-dest">Destaques</label>
          <input type="radio" name="aba-blog" id="aba-rec" />
          <label for="aba-rec">Recentes</label>
          <ul class="aba-painel-blog" data-aba="dest">
            {destaques.map((p) => <li><a href={`/blog/${p.id}`}>{p.data.titulo}<small>{p.data.descricao}</small></a></li>)}
          </ul>
          <ul class="aba-painel-blog" data-aba="rec">
            {recentes.map((p) => <li><a href={`/blog/${p.id}`}>{p.data.titulo}<small>{p.data.descricao}</small></a></li>)}
          </ul>
        </div>
        <div>
          <h3>Categorias</h3>
          <ul>
            {grupos.map((g) => <li><a href={`/blog?secao=${encodeURIComponent(g.secao)}`}>{g.secao} <span class="cat-n">{g.posts.length}</span></a></li>)}
          </ul>
        </div>
      </aside>
    </div>
  </div>
''', "import Migalha from '../../components/Migalha.astro';\nimport { IMAGEM_BLOG } from '../../lib/curadoria';\nimport { paginar } from '../../lib/filtros';",
 '''const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const q = (Astro.url.searchParams.get('q') ?? '').trim().slice(0, 60);
const secaoSel = SECOES.find((x) => x === Astro.url.searchParams.get('secao')) ?? '';
const norm = (t: string): string => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const lista = posts.filter((p) => (!secaoSel || p.data.secao === secaoSel) && (!q || norm(`${p.data.titulo} ${p.data.descricao}`).includes(norm(q))));
const pag = paginar(lista, /^\\d{1,3}$/.test(Astro.url.searchParams.get('pagina') ?? '') ? Number(Astro.url.searchParams.get('pagina')) : 1, 9);
const recentes = posts.slice(0, 3);
const destaques = posts.filter((p) => p.data.secao === 'Guia do comprador').slice(0, 3);''')
print('ok')
