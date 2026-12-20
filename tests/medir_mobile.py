"""Medição mobile (06/11): 320, 360, 390, 414, 768, 1024 em 1 navegador por vez. Mede rolagem lateral, alvos de toque < 44 px,
campos < 16 px, texto base e LCP (4G simulado + CPU 4x via CDP). Uso: python -I tests/medir_mobile.py <base> <saida.json>"""
import sys, json, time, os
from playwright.sync_api import sync_playwright
BASE, SAIDA = sys.argv[1], sys.argv[2]
PAGS0 = [('home', '/'), ('lista', '/imoveis'), ('ficha', '/imovel/1067-apartamento-1-quarto-vista-mar-vila-balnearia'), ('sobre', '/sobre'), ('contato', '/contato'), ('anunciar', '/anunciar'), ('blog', '/blog'), ('favoritos', '/favoritos')]
import os
PAGS = [x for x in PAGS0 if not os.environ.get('PAGS') or x[0] in os.environ['PAGS'].split(',')]
LARGS = [int(x) for x in os.environ.get('LARGS', '320,360,390,414,768,1024').split(',')]
JS = """() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const alvos = [...document.querySelectorAll('a, button, input:not([type=hidden]), select, textarea, summary, [role=button]')].filter(vis).filter((e) => !e.closest('.sr-only') && !e.classList.contains('pular'));
  const caminho = (e) => { const ps = []; let x = e; for (let i = 0; i < 3 && x && x !== document.body; i++, x = x.parentElement) ps.unshift(x.tagName.toLowerCase() + (x.classList[0] ? '.' + x.classList[0] : '')); return ps.join('>'); };
  const pequenos = alvos.filter((e) => { if (e.matches('input') && (e.closest('label') || (e.id && document.querySelector(`label[for="${e.id}"]`)))) return false; if (e.matches('.card h2 a, .card h3 a')) return false; /* link esticado: o alvo é o cartão inteiro (::after) */ if (e.closest('[aria-hidden=true], .isca, dialog:not([open]), details:not([open]) > :not(summary)')) return false; const r = e.getBoundingClientRect(); return (r.height < 44 || r.width < 44) && !(e.tagName === 'A' && e.closest('p, .trilha, .rodape-base, .lgpd, .compartilhar-cp')); }).map((e) => caminho(e) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
  const campos = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea')].filter(vis).filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.name || e.id || e.tagName);
  return { overflowX: document.documentElement.scrollWidth - innerWidth, base: getComputedStyle(document.body).fontSize, pequenos: pequenos.length, exemplosPequenos: pequenos.slice(0, 12), camposMenor16: campos.length, exemplosCampos: campos.slice(0, 4) };
}"""
res = {}
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    for w in LARGS:
        ctx = nav.new_context(viewport={'width': w, 'height': 800 if w < 700 else 1000}, device_scale_factor=2 if w < 700 else 1, has_touch=w < 700, is_mobile=w < 700)
        for nome, path in PAGS:
            pg = ctx.new_page()
            cdp = ctx.new_cdp_session(pg)
            cdp.send('Network.enable')
            cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 1.6 * 1024 * 1024 / 8, 'uploadThroughput': 750 * 1024 / 8})
            cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
            pg.add_init_script("window.__lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});")
            try:
                pg.goto(BASE + path, wait_until='load', timeout=90000)
                time.sleep(2.5)
                m = pg.evaluate(JS)
                m['lcp_ms'] = round(pg.evaluate('window.__lcp'))
                m['cls'] = round(pg.evaluate('window.__cls'), 3)
            except Exception as e:
                m = {'erro': str(e)[:80]}
            res[f'{nome}_{w}'] = m
            print(nome, w, {k: v for k, v in m.items() if k not in ('exemplosPequenos', 'exemplosCampos')}, m.get('exemplosPequenos'), flush=True)
            pg.close()
        ctx.close()
    nav.close()
json.dump(res, open(SAIDA, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
