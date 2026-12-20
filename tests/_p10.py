import os
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')
p = 'pages/imovel/[slug].astro'
s = open(p, encoding='utf8').read()

def cortar(s, ini, fim):
    a = s.index(ini)
    b = s.index(fim, a) + len(fim)
    return s[:a] + s[b:]

s = cortar(s, '        <nav class="ancoras" data-ancoras', '        </nav>\n')
s = cortar(s, '            {predio && (\n              <section aria-labelledby="predio-titulo"', '            )}\n\n')
s = cortar(s, '            <section id="regiao"', '            </section>\n\n')
s = cortar(s, '            {taxa && imovel.preco && (', '            )}\n')
# faixa dourada "Encontrar imóvel ideal" (padrão da referência)
s = s.replace('<h2 id="nao-achou-titulo">Não achou o ideal?</h2>\n              <p>Conte o que você procura. Quando entrar um imóvel assim, o Samuel te avisa pelo WhatsApp.</p>', '<h2 id="nao-achou-titulo">Encontrar imóvel ideal?</h2>\n              <p>Não se preocupe. Deixe seu telefone que o corretor vai te ajudar e avisa quando entrar um imóvel assim.</p>')
open(p, 'w', encoding='utf8').write(s)
print('ok')
