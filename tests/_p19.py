import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

def rw(p, pares):
    s = open(p, encoding='utf8').read()
    for a, b in pares:
        assert a in s, (p, a[:80])
        s = s.replace(a, b, 1)
    open(p, 'w', encoding='utf8').write(s)

rw('components/Carrossel.astro', [("  variante?: 'padrao' | 'quatro' | 'um';", "  variante?: 'padrao' | 'quatro' | 'um' | 'icones' | 'blog';")])

p = 'pages/index.astro'
s = open(p, encoding='utf8').read()
# atalhos em carrossel (como a referência: ícones grandes, 2 por tela no celular, pontos e swipe)
a = s.index('            <ul class="icones6">')
b = s.index('            </ul>', a) + len('            </ul>')
s = s[:a] + '''            <Carrossel rotulo="Atalhos de busca" variante="icones">
              {icones.map((a) => (
                <div class="carrossel-item">
                  <a class="icone6" href={a.url}>
                    <IconeLinha nome={a.icone} tamanho={110} />
                    <span>{a.nome}</span>
                  </a>
                </div>
              ))}
            </Carrossel>''' + s[b:]
# abas: COMPRAR | SUPER DESTAQUE (como a referência)
a = s.index('const abas = [')
b = s.index('].filter((a) => a.lista.length > 0);', a)
s = s[:a] + '''const superDestaque = [...imoveis.filter((i) => i.frenteMar), ...imoveis.filter((i) => i.vistaMar && !i.frenteMar), ...todosDestaques.filter((i) => !i.frenteMar && !i.vistaMar)].slice(0, 12);
const abas = [
  { id: 'comprar', nome: 'Comprar', lista: paraComprar.length ? paraComprar : todosDestaques, todos: '/imoveis?negocio=comprar' },
  { id: 'super-destaque', nome: 'Super destaque', lista: superDestaque, todos: '/imoveis/vista-mar' },
''' + s[b:]
# blog em carrossel (1 cartão por tela no celular, 4 no computador)
a = s.index('            <ul class="blog3">')
b = s.index('            </ul>', a) + len('            </ul>')
blk = s[a:b]
blk = blk.replace('            <ul class="blog3">', '            <Carrossel rotulo="Conteúdos do blog" variante="blog">').replace('                  <li>', '                  <div class="carrossel-item">').replace('                  </li>', '                  </div>')
blk = blk[: blk.rindex('            </ul>')] + '            </Carrossel>'
s = s[:a] + blk + s[b:]
# subtítulo de oportunidades
s = s.replace('            <h2 class="secao-titulo" id="oport-titulo">Oportunidades únicas</h2>\n            <hr class="filete" />', '            <h2 class="secao-titulo" id="oport-titulo">Oportunidades únicas</h2>\n            <hr class="filete" />\n            <p class="secao-sub">Imóveis escolhidos pelo corretor pela vista, pelo preço ou pelo prédio</p>', 1)
open(p, 'w', encoding='utf8').write(s)

# rodapé: grupos como a referência (Institucional · Imóveis · Cliente · Atendimento) + redes em círculos
rw('layouts/Base.astro', [('<span class="rodape-tit">O CORRETOR</span>', '<span class="rodape-tit">INSTITUCIONAL</span>'), ('aria-label="O corretor">', 'aria-label="Institucional">')])
print('ok')
