# Acessibilidade (axe-core do kit_design) + prints 390/1440 + checagem de rolagem horizontal e alvos de toque.
# Chromium do Playwright (sem porta CDP, perfil temporário). Só o NOSSO site, pausa de 1–2 s entre páginas.
# Uso: python -I tests/axe_prints.py https://laupp.com.br D:\...\docs\integracao_prints
import json, random, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/")
SAIDA = Path(sys.argv[2]); SAIDA.mkdir(parents=True, exist_ok=True)
AXE = Path(r"D:\ProjetosClaude\Ferramentas\kit_design\node_modules\axe-core\axe.min.js").read_text(encoding="utf-8")
PAGINAS = [("home", "/"), ("lista", "/imoveis"), ("colecao_frente_mar", "/imoveis/frente-mar"), ("bairro", "/bairro/guilhermina"),
           ("bairro_vazio", "/bairro/vila-sonia"), ("imovel", "/imovel/1066"), ("sobre", "/sobre"), ("contato", "/contato")]
resumo = {}
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    for largura in (390, 1440):
        ctx = nav.new_context(viewport={"width": largura, "height": 900}, bypass_csp=True, locale="pt-BR", device_scale_factor=1)
        pg = ctx.new_page()
        for nome, cam in PAGINAS:
            pg.goto(BASE + cam, wait_until="load"); pg.wait_for_timeout(1500)
            pg.add_script_tag(content=AXE)
            r = pg.evaluate("async () => { const r = await axe.run(document, {runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}); return r.violations.map(v => ({id: v.id, impacto: v.impact, n: v.nodes.length, alvo: v.nodes.slice(0,2).map(n => n.target.join(' '))})); }")
            rolagem = pg.evaluate("() => document.documentElement.scrollWidth > document.documentElement.clientWidth")
            pequenos = pg.evaluate("() => [...document.querySelectorAll('a,button,summary,input,select,textarea')].filter(e => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && !e.closest('.isca,.sr-only,.pular') && (b.height < 24 || b.width < 24); }).length") if largura == 390 else None
            pg.screenshot(path=str(SAIDA / f"{nome}_{largura}.png"), full_page=False)
            resumo[f"{nome}_{largura}"] = {"axe": r, "rolagem_horizontal": rolagem, "alvos_menores_24px": pequenos}
            print(f"{nome:20} {largura:5}  axe {len(r)} {[v['id'] + ':' + str(v['impacto']) for v in r]}  rolagem={rolagem}  alvos<24px={pequenos}", flush=True)
            time.sleep(random.uniform(1, 2))
        ctx.close()
    nav.close()
(SAIDA / "axe_resumo.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=1), encoding="utf-8")
