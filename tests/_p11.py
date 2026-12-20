import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')
p = 'pages/imovel/[slug].astro'
s = open(p, encoding='utf8').read()

def cortar(s, ini, fim, incluir_fim=True):
    a = s.index(ini)
    b = s.index(fim, a) + (len(fim) if incluir_fim else 0)
    return s[:a] + s[b:]

# topo do cartão e valor
s = s.replace('<span>{negocioRotulo(imovel)}</span>\n              <span>Cód. {imovel.codigo}</span>', '<span>Imóvel</span>\n              <span>Cód. imóvel: {imovel.codigo}</span>')
s = s.replace("""              {textoPreco}
            </p>
            {m2 && <p class="preco-m2">{reais(m2)} por m²</p>}""", """              <span class="rot-valor">Valor</span>
              <span>{textoPrecoCent}</span>
            </p>""")
s = s.replace("const textoPreco =", "const textoPrecoCent = '';\nconst textoPreco =", 1)
s = re.sub(r"const textoPrecoCent = '';\n", "", s)
s = s.replace("const iniciais =", "const textoPrecoCent = !imovel || imovel.sobConsulta || precoPrincipal === null ? 'Preço sob consulta' : `${reaisCentavos(precoPrincipal)}${!imovel.venda ? '/mês' : ''}`;\nconst iniciais =", 1)
# sem selos de pagamento, sem modos/visita, sem horário
s = cortar(s, '            {pagamento.length > 0 && (\n              <ul class="selos-pagamento"', '            )}\n')
s = cortar(s, '            <div class="modos" role="group"', '            </div>\n')
s = s.replace('botao="Agendar visita">', 'botao="Tenho interesse">')
s = cortar(s, '              <fieldset class="visita" slot="extras" data-visita hidden>', '              </fieldset>\n')
s = s.replace('<FormLead codigo={imovel.codigo} enviado={enviado} contexto="imovel" botao="Tenho interesse">\n            </FormLead>', '<FormLead codigo={imovel.codigo} enviado={enviado} contexto="imovel" botao="Tenho interesse" />')
s = cortar(s, '            <p class="lateral-hor">', '</p>\n')
# telefone do corretor + compartilhar
s = s.replace("<span class=\"corretor-creci\">Corretor{imovel.corretor.creci ? ` · CRECI-SP ${imovel.corretor.creci}` : ''}</span>", "<span class=\"corretor-creci\">CRECI-SP {imovel.corretor.creci ?? MARCA.creci}</span>\n                <a class=\"corretor-tel\" href={MARCA.telefoneLink}>{MARCA.telefoneVisivel}</a>")
s = s.replace("          </aside>\n", "            <p class=\"compartilhar-cp\">Compartilhar nas redes sociais:\n              <a href={`https://wa.me/?text=${encodeURIComponent(url)}`} rel=\"noopener noreferrer\" target=\"_blank\">WhatsApp</a> ·\n              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} rel=\"noopener noreferrer\" target=\"_blank\">Facebook</a>\n            </p>\n          </aside>\n", 1)
# sem barra fixa de contato e com WhatsApp flutuante
a = s.index('        <div class="barra-fixa" data-barra-fixa>')
b = s.index('        </div>\n', s.index('data-abrir-visita', a)) + len('        </div>\n')
s = s[:a] + s[b:]
s = s.replace('zapFlutuante={false}', 'zapFlutuante={true}')
open(p, 'w', encoding='utf8').write(s)
print('ok')
