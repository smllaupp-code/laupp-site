import os
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app')

def rw(p, pares):
    s = open(p, encoding='utf8').read()
    for a, b in pares:
        assert a in s, (p, a[:80])
        s = s.replace(a, b, 1)
    open(p, 'w', encoding='utf8').write(s)

# ---- config: META_PIXEL_ID e modo teste
rw('src/lib/config.ts', [
    ("  ga4Id: string;\n", "  ga4Id: string;\n  /** META_PIXEL_ID (só dígitos). Vazio = Pixel da Meta desligado. Só carrega depois do aceite de cookies. */\n  metaPixelId: string;\n  /** META_PIXEL_TESTE=1 (prévia): o Pixel só carrega com ?pixel_teste=1 na URL, para teste sem sujar os dados. */\n  metaPixelTeste: boolean;\n"),
    ("    ga4Id: ", "    metaPixelId: /^\\d{10,20}$/.test(texto('META_PIXEL_ID', '')) ? texto('META_PIXEL_ID', '') : '',\n    metaPixelTeste: ambiente !== 'producao' && texto('META_PIXEL_TESTE', '0') === '1',\n    ga4Id: "),
])

# ---- CSP: só os domínios da Meta, só com o Pixel configurado
rw('src/lib/seguranca.ts', [
    ("export async function cabecalhosSeguranca(opcoes: { ga4?: boolean } = {}): Promise<Record<string, string>> {", "const META_SCRIPT = 'https://connect.facebook.net';\nconst META_CONNECT = 'https://www.facebook.com https://connect.facebook.net';\n\nexport async function cabecalhosSeguranca(opcoes: { ga4?: boolean; meta?: boolean } = {}): Promise<Record<string, string>> {"),
    ("  const ga = opcoes.ga4 === true;", "  const ga = opcoes.ga4 === true;\n  const meta = opcoes.meta === true;"),
    ("${ga ? ` ${GOOGLE_SCRIPT}` : ''}`,", "${ga ? ` ${GOOGLE_SCRIPT}` : ''}${meta ? ` ${META_SCRIPT}` : ''}`,"),
    ("${ga ? ` ${GOOGLE_CONNECT}` : ''}`,", "${ga ? ` ${GOOGLE_CONNECT}` : ''}${meta ? ` ${META_CONNECT}` : ''}`,"),
])
rw('src/middleware.ts', [("cabecalhosSeguranca({ ga4: !!config().ga4Id })", "cabecalhosSeguranca({ ga4: !!config().ga4Id, meta: !!config().metaPixelId })")])

# ---- Base: atributos para o script (o Pixel só existe no HTML como número; nada carrega sem aceite)
s = open('src/layouts/Base.astro', encoding='utf8').read()
s = s.replace("const cookieDemo = !ga4 && cfg.cookieDemo ? '1' : undefined;", "const cookieDemo = !ga4 && cfg.cookieDemo ? '1' : undefined;\n// Meta Pixel: produção = site oficial indexável; prévia = só em modo teste (?pixel_teste=1).\nconst metaPixel = cfg.metaPixelId && (indexavel || cfg.metaPixelTeste) ? cfg.metaPixelId : undefined;\nconst metaTeste = cfg.metaPixelTeste && !indexavel ? '1' : undefined;", 1)
s = s.replace('<html lang="pt-BR" data-theme="light" data-ga4={ga4} data-cookie-demo={cookieDemo}>', '<html lang="pt-BR" data-theme="light" data-ga4={ga4} data-cookie-demo={cookieDemo} data-meta-pixel={metaPixel} data-meta-teste={metaTeste}>', 1)
s = s.replace("{(ga4 || cookieDemo) && <> · <a href=\"/privacidade\" data-abrir-consentimento>", "{(ga4 || cookieDemo || metaPixel) && <> · <a href=\"/privacidade\" data-abrir-consentimento>", 1)
open('src/layouts/Base.astro', 'w', encoding='utf8').write(s)
assert 'data-meta-pixel' in s

# ---- prévia: Pixel em modo teste (só com ?pixel_teste=1); produção: ligado
rw('scripts/publicar_teste.mjs', [("  AREA_CLIENTE: PRODUCAO ? '0' : '1',\n", "  AREA_CLIENTE: PRODUCAO ? '0' : '1',\n  // Meta Pixel (dataset 509272923192164): produção ligado; prévia só com ?pixel_teste=1 (teste sem sujar os dados).\n  META_PIXEL_ID: '509272923192164',\n  META_PIXEL_TESTE: PRODUCAO ? '0' : '1',\n")])
print('ok')
