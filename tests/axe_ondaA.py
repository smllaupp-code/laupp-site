# axe-core (kit_design) nas páginas da Onda A, 390 e 1440, tema claro e escuro, com o aviso de cookies visível e com
# a gaveta/o painel de filtros abertos. Só o NOSSO site/prévia. Uso: python -I tests/axe_ondaA.py <BASE> <SAIDA.json>
import json, sys, time, random
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/"); SAIDA = Path(sys.argv[2])
AXE = Path(r"D:\ProjetosClaude\Ferramentas\kit_design\node_modules\axe-core\axe.min.js").read_text(encoding="utf-8")
PAGINAS = [("home", "/"), ("lista", "/imoveis"), ("lista_filtros", "/imoveis?negocio=comprar&bairro=aviacao,guilhermina&quartos=2&caract=mobiliado"),
           ("lista_vazia", "/imoveis?quartos=4&caract=na-planta"), ("lista_mapa", "/imoveis?visao=mapa"), ("imovel", "/imovel/1058"), ("bairro", "/bairro/guilhermina")]
REGRAS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']
JS = "async () => { const r = await axe.run(document, {runOnly: %s}); return r.violations.map(v => ({id: v.id, impacto: v.impact, n: v.nodes.length, alvo: v.nodes.slice(0,3).map(n => n.target.join(' '))})); }" % json.dumps(REGRAS)
resumo = {}; total = 0
with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    for tema in ("light", "dark"):
        for largura, movel in ((390, True), (1440, False)):
            ctx = nav.new_context(viewport={"width": largura, "height": 900}, locale="pt-BR", is_mobile=movel, has_touch=movel, color_scheme=tema, bypass_csp=True)
            ctx.add_init_script(f"try{{localStorage.setItem('laupp-tema','{tema}')}}catch(e){{}}")
            pg = ctx.new_page()
            def rodar(nome):
                global total
                pg.add_script_tag(content=AXE)
                r = pg.evaluate(JS); total += len(r)
                resumo[f"{nome}_{largura}_{tema}"] = r
                print(f"{nome:16} {largura:5} {tema:5} axe {len(r)} {[v['id'] + ':' + str(v['n']) + ' ' + ' | '.join(v['alvo'][:2]) for v in r]}", flush=True)
            for nome, cam in PAGINAS:
                pg.goto(BASE + cam, wait_until="load"); pg.wait_for_timeout(2200)
                if nome == "lista_mapa": pg.wait_for_timeout(2500)
                rodar(nome); time.sleep(random.uniform(1, 2))
            if movel:
                pg.goto(BASE + "/", wait_until="load"); pg.wait_for_timeout(1500); pg.click("[data-abrir-gaveta]"); pg.wait_for_timeout(600); rodar("gaveta_aberta")
                pg.goto(BASE + "/imoveis", wait_until="load"); pg.wait_for_timeout(1500); pg.click("[data-abrir-painel]"); pg.wait_for_timeout(600); rodar("filtros_abertos")
            else:
                pg.goto(BASE + "/", wait_until="load"); pg.wait_for_timeout(1500); pg.click(".mega-btn"); pg.wait_for_timeout(400); rodar("mega_menu")
            ctx.close()
    nav.close()
SAIDA.write_text(json.dumps(resumo, ensure_ascii=False, indent=1), encoding="utf-8")
print("TOTAL violações:", total)
