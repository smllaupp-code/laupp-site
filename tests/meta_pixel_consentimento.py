"""Prova do consentimento do Meta Pixel na prévia (modo teste ?pixel_teste=1). Toda requisição à Meta é BLOQUEADA no
navegador de teste (nada chega à Meta; os dados reais não são sujos): o teste só registra se o site TENTOU falar com a Meta.
Uso: python -I tests/meta_pixel_consentimento.py <base>"""
import sys, time, json
from playwright.sync_api import sync_playwright
B = sys.argv[1]
META = ('facebook.com', 'facebook.net')
PROIBIDOS = ['nome', 'telefone', 'email', 'e-mail', 'rua', 'endereco', 'cep', 'whatsapp']
falhas = []


def rodada(nav, caminho, acao):
    ctx = nav.new_context(viewport={'width': 1366, 'height': 900})
    tentativas = []
    ctx.route('**/*', lambda r: (tentativas.append(r.request.url), r.abort()) if any(m in r.request.url for m in META) else r.continue_())
    pg = ctx.new_page(); pg.goto(B + caminho, wait_until='load'); time.sleep(3.5)
    if acao:
        pg.get_by_role('button', name=acao, exact=True).first.click(); time.sleep(2.5)
    fila = pg.evaluate("window.fbq ? JSON.stringify(window.fbq.queue || []) : '[]'")
    ctx.close()
    return tentativas, json.loads(fila)


with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    t, f = rodada(nav, '/?pixel_teste=1', None)
    print('1) sem escolher nada: requisições à Meta =', len(t)); falhas += [] if not t else ['sem escolha']
    t, f = rodada(nav, '/?pixel_teste=1', 'Recusar')
    print('2) recusou: requisições à Meta =', len(t)); falhas += [] if not t else ['recusou']
    t, f = rodada(nav, '/?pixel_teste=1', 'Aceito')
    pv = any(x[:2] == ['track', 'PageView'] for x in f)
    print('3) aceitou: tentou carregar a Meta =', any('fbevents.js' in u for u in t), '| PageView na fila =', pv); falhas += [] if (t and pv) else ['aceitou sem PageView']
    t, f = rodada(nav, '/imovel/1067-apartamento-1-quarto-vista-mar-vila-balnearia?pixel_teste=1', 'Aceito')
    vc = [x for x in f if x[:2] == ['track', 'ViewContent']]
    print('4) ficha: ViewContent =', vc[0][2] if vc else None)
    texto = json.dumps(f, ensure_ascii=False).lower()
    vaz = [w for w in PROIBIDOS if w in texto]
    falhas += [] if vc and not vaz else ['ViewContent ausente ou com dado proibido ' + str(vaz)]
    t, f = rodada(nav, '/', 'Aceito')
    print('5) prévia SEM ?pixel_teste: requisições à Meta =', len(t)); falhas += [] if not t else ['prévia sem flag carregou']
    nav.close()
print('RESULTADO:', 'PASSOU' if not falhas else 'FALHOU ' + '; '.join(falhas))
