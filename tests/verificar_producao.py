"""Verificação pós-promoção em https://laupp.com.br (só leitura; NÃO envia formulário). Uso: python -I tests/verificar_producao.py [--prints]
Checa status, robots/sitemap, meta robots indexável, canonical, 10 redirecionamentos 301 aleatórios, a área do cliente desligada
e a ficha 1066 sem "Kennedy/Castelo Branco". Pausa de 1–2 s entre pedidos (é o NOSSO site)."""
import json, random, re, sys, time, urllib.request
from pathlib import Path
B = 'https://laupp.com.br'
RAIZ = Path(__file__).resolve().parents[1]
ok = True


class SemSeguir(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def get(cam, seguir=True):
    op = urllib.request.build_opener() if seguir else urllib.request.build_opener(SemSeguir)
    req = urllib.request.Request(B + cam, headers={'User-Agent': 'laupp-verificacao/1.0'})
    try:
        r = op.open(req, timeout=30)
        return r.status, r.headers, r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return e.code, e.headers, (e.read() or b'').decode('utf-8', 'replace')


def checa(nome, cond, extra=''):
    global ok
    ok &= bool(cond)
    print(('OK  ' if cond else 'FALHA ') + nome + (f' — {extra}' if extra else ''))


for cam in ['/', '/imoveis', '/imovel/1067-apartamento-1-quarto-vista-mar-vila-balnearia', '/blog', '/predio/edificio-iris-vila-balnearia']:
    s, h, html = get(cam)
    m = re.search(r'<meta name="robots" content="([^"]+)"', html)
    c = re.search(r'<link rel="canonical" href="([^"]+)"', html)
    checa(f'{cam} 200 indexável e canonical laupp.com.br', s == 200 and m and 'noindex' not in m.group(1) and c and c.group(1).startswith(B), f'{s} {m and m.group(1)} {c and c.group(1)}')
    time.sleep(random.uniform(1, 2))
s, h, t = get('/robots.txt')
checa('robots.txt de produção (sem Disallow total, com sitemap)', s == 200 and 'Sitemap: https://laupp.com.br/sitemap.xml' in t and not re.search(r'User-agent: \*\nDisallow: /\n', t))
s, h, t = get('/sitemap.xml')
checa('sitemap índice', s == 200 and t.count('<sitemap>') >= 10, f'{t.count("<sitemap>")} filhos')
mapa = json.load(open(RAIZ / 'src' / 'lib' / 'mapa_301.json', encoding='utf-8'))['p']
for antigo, novo in random.sample(sorted(mapa.items()), 10):
    s, h, _ = get(antigo, seguir=False)
    loc = (h.get('Location') or '') if h else ''
    checa(f'301 {antigo}', s == 301 and loc.replace(B, '').split('?')[0] == novo, f'{s} → {loc}')
    time.sleep(random.uniform(1, 2))
s, h, t = get('/area-do-cliente')
checa('área do cliente desligada (em breve, sem formulário de e-mail, noindex)', 'Em breve' in t and 'name="email"' not in t and 'noindex' in t)
s, h, t = get('/imovel/1066-apartamento-1-quarto-vista-mar-vila-caicara')
checa('ficha 1066 sem Kennedy/Castelo Branco', s == 200 and 'Kennedy' not in t and 'Castelo Branco' not in t)
print('RESULTADO:', 'TUDO OK' if ok else 'HÁ FALHAS — avaliar rollback')

if '--prints' in sys.argv:
    from playwright.sync_api import sync_playwright
    out = RAIZ.parent / 'docs' / 'v5_prints' / 'producao_v5'
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        nav = p.chromium.launch(headless=True)
        for nome, w, h2, movel in (('android_412', 412, 915, True), ('iphone_390', 390, 844, True), ('pc_1440', 1440, 900, False)):
            ctx = nav.new_context(viewport={'width': w, 'height': h2}, is_mobile=movel, has_touch=movel, device_scale_factor=2 if movel else 1)
            pg = ctx.new_page(); pg.goto(B + '/', wait_until='load'); time.sleep(3)
            pg.screenshot(path=str(out / f'home_{nome}_capa.png'))
            for y in range(0, pg.evaluate('document.documentElement.scrollHeight'), 700):
                pg.evaluate(f'scrollTo(0,{y})'); time.sleep(0.1)
            pg.evaluate('scrollTo(0,0)'); time.sleep(0.5)
            pg.screenshot(path=str(out / f'home_{nome}_inteira.png'), full_page=True)
            ctx.close()
        nav.close()
    print('prints em', out)
