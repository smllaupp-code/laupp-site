# axe-core + CLS na home da prévia, 390/1440, claro/escuro.
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://laupp-site-preview.pages.dev/"
AXE = Path(r"D:\ProjetosClaude\Ferramentas\kit_design\node_modules\axe-core\axe.min.js").read_text(encoding="utf-8")
JS = """async () => { const r = await axe.run(document, {runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']});
  return r.violations.map(v => [v.id, v.impact, v.nodes.length, v.nodes.slice(0,2).map(n => n.target.join(' '))]); }"""
CLS = """new Promise(r => { let s = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) s += e.value })
  .observe({type: 'layout-shift', buffered: true}); setTimeout(() => r(s), 500) })"""
tot = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for tema in ("light", "dark"):
        for w, m in ((390, True), (1440, False)):
            c = b.new_context(viewport={"width": w, "height": 900}, is_mobile=m, has_touch=m, color_scheme=tema, bypass_csp=True)
            c.add_init_script("try{localStorage.setItem('laupp-tema','%s')}catch(e){}" % tema)
            pg = c.new_page()
            pg.goto(URL, wait_until="networkidle")
            cls = pg.evaluate(CLS)
            for y in range(0, 6000, 600):
                pg.evaluate(f"window.scrollTo(0,{y})")
                pg.wait_for_timeout(150)
            pg.add_script_tag(content=AXE)
            r = pg.evaluate(JS)
            tot += len(r)
            print(tema, w, "CLS", round(cls, 4), r)
            c.close()
    b.close()
print("TOTAL violacoes", tot)
