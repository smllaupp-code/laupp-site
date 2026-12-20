import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

# ---- Base: fontes locais, preload, tipografia por último; sem Google Fonts
p = 'layouts/Base.astro'
s = open(p, encoding='utf8').read()
s = re.sub(r'    <link rel="preconnect" href="https://fonts.googleapis.com" />\n', '', s)
s = re.sub(r'    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n', '', s)
s = re.sub(r'    <!-- Fontes do Google[^\n]*\n', '', s)
s = re.sub(r'    <link id="fontes-google"[^\n]*\n', '', s)
s = re.sub(r'    <noscript><link rel="stylesheet" href="https://fonts.googleapis.com[^\n]*\n', '', s)
s = s.replace('    <link rel="preconnect" href="https://imagedelivery.net" />', '    <link rel="preconnect" href="https://imagedelivery.net" />\n    <link rel="preload" href="/fonts/lora-latin.woff2" as="font" type="font/woff2" crossorigin />\n    <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin />', 1)
s = s.replace("import '../styles/v5cp2.css';", "import '../styles/v5cp2.css';\nimport '../styles/tipografia.css';", 1)
open(p, 'w', encoding='utf8').write(s)

# ---- ficha: barra fixa de contato no celular (preço + WhatsApp + Agendar)
p = 'pages/imovel/[slug].astro'
s = open(p, encoding='utf8').read()
marca = '        <section class="nao-achou"'
barra = '''        <div class="barra-fixa" data-barra-fixa>
          <p class="barra-fixa-preco">
            <strong>{textoPreco}</strong>
            <small>Cód. {imovel.codigo}</small>
          </p>
          {zap && <a class="btn btn-whats barra-fixa-zap" href={zap} rel="noopener noreferrer" target="_blank" aria-label="Chamar no WhatsApp"><Icone nome="zap" tamanho={22} traco={1.6} /></a>}
          <a class="btn btn-ouro" href="#contato" data-abrir-visita>Agendar visita</a>
        </div>

'''
if 'data-barra-fixa' not in s:
    i = s.index('      </>') if '      </>' in s else -1
    # coloca antes do fechamento do bloco do imóvel: logo depois da seção "nao-achou"
    a = s.index(marca)
    b = s.index('        </section>\n', a) + len('        </section>\n')
    s = s[:b] + '\n' + barra + s[b:]
s = s.replace('zapFlutuante={true}', 'zapFlutuante={!imovel}', 1)
s = s.replace("  barraInferior={", "  barraInferior={!!imovel}\n  barraInferiorAntiga={", 1) if False else s
open(p, 'w', encoding='utf8').write(s)

# ---- lista: botão do painel com rótulo "Ver resultados" no celular
p = 'components/PaginaLista.astro'
s = open(p, encoding='utf8').read()
s = s.replace('<span data-ver-txt>Buscar</span>', '<span data-ver-txt><span class="so-desk">Buscar</span><span class="so-mob">Ver resultados</span></span>', 1)
open(p, 'w', encoding='utf8').write(s)
print('ok')
