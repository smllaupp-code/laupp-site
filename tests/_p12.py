import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

# ---------------- FICHA: título curto, migalha e sem extras
p = 'pages/imovel/[slug].astro'
s = open(p, encoding='utf8').read()
a = s.index('                <ol class="trilha">')
b = s.index('                </ol>', a) + len('                </ol>')
s = s[:a] + '''                <ol class="trilha">
                  <li><a href="/">Início</a></li>
                  <li aria-hidden="true">/</li>
                  <li><a href="/imoveis">Imóveis {imovel.venda ? 'à venda' : 'para alugar'}</a></li>
                  <li aria-hidden="true">/</li>
                  <li><a href="/imoveis">{imovel.categoriaRotulo}s {imovel.venda ? 'à venda' : 'para alugar'}</a></li>
                  {imovel.bairro && (
                    <>
                      <li aria-hidden="true">/</li>
                      <li><a href={`/bairro/${slugBairro(imovel.bairro)}`}>{imovel.bairro}</a></li>
                    </>
                  )}
                  <li aria-hidden="true">/</li>
                  <li aria-current="page">Cód. {imovel.codigo}</li>
                </ol>''' + s[b:]
# selos, título, subtítulo e linha de local: troca por H1 curto
a = s.index("              {selos.length > 0 && <p class=\"selos selos--ficha\">")
b = s.index("              <p class:list={['preco', 'preco-cel'")
s = s[:a] + "              <h1 id=\"imovel-titulo\">{imovel.categoriaRotulo} {imovel.venda ? 'à venda' : 'para alugar'}{imovel.bairro ? `, ${imovel.bairro}` : ''} - Praia Grande/SP</h1>\n" + s[b:]
open(p, 'w', encoding='utf8').write(s)

# ---------------- ANUNCIAR: 2 colunas (passos e benefícios à esquerda, formulário à direita)
p = 'pages/anunciar.astro'
s = open(p, encoding='utf8').read()
s = s.replace('<div class="conteiner pagina-interna">\n    <h2 class="titulo-centro">Como funciona?</h2>', '<div class="conteiner pagina-interna anunciar-grade">\n    <div class="anunciar-esq">\n    <h2 class="titulo-esq">Como funciona?</h2>', 1)
s = s.replace('    <h2 class="titulo-centro">Benefícios que oferecemos</h2>', '    <h2 class="titulo-esq">Benefícios que oferecemos</h2>', 1)
s = s.replace('    </div>\n    <section class="form-anunciar"', '    </div>\n    </div>\n    <section class="form-anunciar"', 1)
s = s.replace('<h2 class="titulo-centro" id="form-titulo">Anunciar seu imóvel</h2>', '<h2 class="titulo-form" id="form-titulo">Preencha o formulário abaixo e anuncie seu imóvel conosco!</h2>', 1)
open(p, 'w', encoding='utf8').write(s)

# ---------------- LISTA: migalha "Imóveis à venda" e botão único COMPRAR/ALUGAR
p = 'components/PaginaLista.astro'
s = open(p, encoding='utf8').read()
s = s.replace("          <li aria-current=\"page\">Imóveis</li>", "          <li aria-current=\"page\">Imóveis {f.negocio === 'alugar' ? 'para alugar' : 'à venda'}</li>")
s = s.replace("nomeBairro ? `${noBairro(nomeBairro)}, Praia Grande` : 'em Praia Grande',", "nomeBairro ? `${noBairro(nomeBairro)}, Praia Grande` : 'em Praia Grande',")
s = s.replace("  f.negocio === 'alugar' ? 'para alugar' : f.negocio === 'comprar' ? 'à venda' : '',", "  f.negocio === 'alugar' ? 'para alugar' : 'à venda',")
open(p, 'w', encoding='utf8').write(s)

p = 'scripts/lista.ts'
t = open(p, encoding='utf8').read()
t = t.replace("  form.addEventListener('submit', (ev) => {", "  // Botão único COMPRAR/ALUGAR (como na referência): clicar troca de um para o outro.\n  form.querySelector<HTMLElement>('.seg--negocio')?.addEventListener('click', (ev) => {\n    ev.preventDefault();\n    const rs = [...form.querySelectorAll<HTMLInputElement>('.seg--negocio input')];\n    const atual = rs.findIndex((r) => r.checked);\n    rs[(atual + 1) % rs.length].checked = true;\n  });\n  form.addEventListener('submit', (ev) => {", 1)
open(p, 'w', encoding='utf8').write(t)
print('ok')
