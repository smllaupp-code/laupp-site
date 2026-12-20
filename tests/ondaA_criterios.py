# Critérios de pronto da Onda A (PLANO_REDESIGN.md §3) medidos no navegador. Só o NOSSO site/prévia.
# Uso: python -I tests/ondaA_criterios.py <BASE>     (sai com código 1 se algum critério falhar)
import json, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/")
resultados: list[tuple[str, bool, str]] = []


def checa(nome: str, ok: bool, detalhe: str = "") -> None:
    resultados.append((nome, bool(ok), detalhe))
    print(("PASSOU " if ok else "FALHOU ") + nome + (f"  [{detalhe}]" if detalhe else ""), flush=True)


H2_HOME = ["Separamos alguns imóveis para você", "Imóveis em destaque", "Oportunidades únicas", "Leia nossos conteúdos"]

with sync_playwright() as p:
    nav = p.chromium.launch(headless=True)
    for largura, altura, movel in ((1440, 900, False), (390, 844, True)):
        ctx = nav.new_context(viewport={"width": largura, "height": altura}, locale="pt-BR", is_mobile=movel, has_touch=movel)
        pg = ctx.new_page()
        tag = f"[{largura}] "
        pg.goto(BASE + "/", wait_until="load"); pg.wait_for_timeout(2500)
        # A1 aviso de cookies
        alt = pg.evaluate("() => document.querySelector('#cc-main .cm')?.getBoundingClientRect().height ?? -1")
        limite = 88 if movel else 150
        checa(tag + f"A1 altura do aviso ≤ {limite}px", 0 < alt <= limite, f"{alt:.0f}px")
        classes = pg.evaluate("() => [...document.querySelectorAll('#cc-main .cm [data-role=all],#cc-main .cm [data-role=necessary]')].map(b => b.className + '|' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height))")
        checa(tag + "A1 Aceitar e Recusar com mesma classe e tamanho", len(classes) == 2 and classes[0] == classes[1], str(classes))
        # botão de busca visível sem rolar, com o aviso
        vis = pg.evaluate("() => { const b = document.querySelector('[data-ver]').getBoundingClientRect(); const c = document.querySelector('#cc-main .cm').getBoundingClientRect(); return {fundo: b.bottom, topo_cookie: c.top, h: innerHeight}; }")
        checa(tag + "A1/A4 botão de busca visível na 1ª tela (acima do aviso)", vis["fundo"] <= vis["topo_cookie"] + 1 and vis["fundo"] <= vis["h"], str(vis))
        # A2 cabeçalho fixo
        pos = pg.evaluate("() => getComputedStyle(document.querySelector('[data-topo]')).position")
        pg.mouse.wheel(0, 900); pg.wait_for_timeout(500)
        topo = pg.evaluate("() => document.querySelector('[data-topo]').getBoundingClientRect().top")
        solido = pg.evaluate("() => document.querySelector('[data-topo]').classList.contains('topo--solido')")
        checa(tag + "A2 cabeçalho sticky e sólido ao rolar", pos == "sticky" and abs(topo) < 1 and solido, f"{pos} top={topo} solido={solido}")
        h = pg.evaluate("() => document.querySelector('[data-topo]').offsetHeight")
        checa(tag + "A2 altura do cabeçalho", h == (64 if movel else 84), f"{h}px")
        # A4 ordem dos h2
        pg.evaluate("() => scrollTo(0, 0)")
        h2s = pg.evaluate("() => [...document.querySelectorAll('main h2')].map(h => h.textContent.trim())")
        base = [h for h in h2s if h in H2_HOME]
        esperado = [h for h in H2_HOME if h in h2s]
        checa(tag + "A4 ordem dos h2 da home confere", base == esperado and len(base) >= 3, " > ".join(h2s)[:240])
        n_h1 = pg.evaluate("() => document.querySelectorAll('h1').length")
        linhas = pg.evaluate("() => { const h = document.querySelector('h1'); const lh = parseFloat(getComputedStyle(h).lineHeight); return Math.round(h.getBoundingClientRect().height / lh); }")
        checa(tag + "A4 H1 único e ≤ 2 linhas", n_h1 == 1 and linhas <= 2, f"{linhas} linha(s)")
        checa(tag + "A4 sem rolagem horizontal na home", not pg.evaluate("() => document.documentElement.scrollWidth > document.documentElement.clientWidth"))
        # seções 9 e 10 não renderizam vazias
        vazias = pg.evaluate("() => [...document.querySelectorAll('main section')].filter(s => s.textContent.trim().length < 5).length")
        checa(tag + "A4 nenhuma seção vazia", vazias == 0, str(vazias))
        # A3 cartão
        c = pg.evaluate("""() => { const c = document.querySelector('.card'); if (!c) return null;
          const q = (s) => c.querySelector(s); const ord = ['.card-foto', '.card-local', 'h2,h3', '.card-preco', '.card-dados', '.card-pe'].map((s) => { const e = q(s); return e ? e.getBoundingClientRect().top : -1; });
          const fav = q('[data-fav]').getBoundingClientRect(); const foto = q('.card-foto').getBoundingClientRect();
          return { ord, favw: fav.width, favh: fav.height, prop: foto.width / foto.height, itens: q('.card-dados') ? q('.card-dados').children.length : 0, cor: getComputedStyle(q('.card-preco')).color }; }""")
        if c:
            ordenado = all(c["ord"][i] >= 0 for i in range(6)) and c["ord"] == sorted(c["ord"])
            checa(tag + "A3 8 itens do cartão em ordem (mídia, bairro, título, preço, dados, rodapé)", ordenado, str(c["ord"]))
            checa(tag + "A3 área de toque do coração ≥ 44x44", c["favw"] >= 44 and c["favh"] >= 44, f"{c['favw']}x{c['favh']}")
            checa(tag + "A3 dados do cartão ≤ 4 itens", 1 <= c["itens"] <= 4, str(c["itens"]))
        # A2 gaveta (celular)
        if movel:
            pg.click("[data-abrir-gaveta]"); pg.wait_for_timeout(500)
            aberto = pg.evaluate("() => document.querySelector('[data-gaveta]').open")
            link_h = pg.evaluate("() => document.querySelector('.gaveta-nav a').getBoundingClientRect().height")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
            fechado = not pg.evaluate("() => document.querySelector('[data-gaveta]').open")
            foco = pg.evaluate("() => document.activeElement?.hasAttribute('data-abrir-gaveta')")
            checa(tag + "A2 gaveta abre, links 56px, Esc fecha e devolve o foco", aberto and link_h >= 56 and fechado and foco, f"aberto={aberto} link={link_h} fechado={fechado} foco={foco}")
        # A2 favoritos
        pg.evaluate("() => scrollTo(0, 1500)"); pg.wait_for_timeout(400)
        pg.locator("[data-fav]").first.scroll_into_view_if_needed()
        pg.locator("[data-fav]").first.click(force=True); pg.wait_for_timeout(500)
        cont = pg.evaluate("() => { const n = document.querySelector('[data-fav-count]'); return n && !n.hidden ? n.textContent : null; }")
        checa(tag + "A2 contador de favoritos atualiza ao clicar no coração", cont == "1", str(cont))
        # ---- lista
        pg.goto(BASE + "/imoveis?negocio=comprar&quartos=2", wait_until="load"); pg.wait_for_timeout(1800)
        n_cards = pg.evaluate("() => document.querySelectorAll('[data-resultados] > article.card').length")
        status = pg.evaluate("() => document.querySelector('[data-status]').textContent")
        h1 = pg.evaluate("() => document.querySelector('h1').textContent")
        chips = pg.evaluate("() => [...document.querySelectorAll('.chips .chip span:first-child')].map(s => s.textContent)")
        checa(tag + "A5 contagem do H1/status = cartões na página", str(n_cards) in h1 and str(n_cards) in status, f"{n_cards} | {h1} | {status}")
        checa(tag + "A5 chips refletem a URL", set(chips) >= {"Comprar", "2+ quartos"}, str(chips))
        if not movel:
            sticky = pg.evaluate("() => getComputedStyle(document.querySelector('[data-painel]')).position")
            checa(tag + "A5 painel de filtros sticky 300px", sticky == "sticky" and pg.evaluate("() => Math.round(document.querySelector('[data-painel]').getBoundingClientRect().width)") == 300)
            # contagem ao vivo
            pg.click("summary:has-text('Características')"); pg.check("input[name=caract][value=mobiliado]"); pg.wait_for_timeout(900)
            txt = pg.evaluate("() => document.querySelector('[data-ver-txt]').textContent")
            real = pg.evaluate("""async () => { const sp = new URLSearchParams(location.search); sp.append('caract', 'mobiliado'); const r = await fetch('/api/contagem?' + sp.toString()); return (await r.json()).total; }""")
            checa(tag + "A5 botão 'Ver N imóveis' = contagem real", f"Ver {real} " in txt or (real == 0 and "Nenhum" in txt), f"{txt} / {real}")
        else:
            barra = pg.evaluate("() => { const b = document.querySelector('[data-barra-lista]').getBoundingClientRect(); const c = document.querySelector('#cc-main .cm')?.getBoundingClientRect(); return { fundo: b.bottom, cookie_top: c ? c.top : 9999, h: b.height }; }")
            checa(tag + "A5 barra inferior (56px) acima do aviso de cookies", barra["h"] == 56 and barra["fundo"] <= barra["cookie_top"] + 1, str(barra))
            # clicar em Filtros com o aviso visível
            topo = pg.evaluate("() => { const b = document.querySelector('[data-abrir-painel]').getBoundingClientRect(); const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!e?.closest('[data-abrir-painel]'); }")
            checa(tag + "A1 botão Filtros clicável com o aviso visível", topo)
            pg.click("[data-abrir-painel]"); pg.wait_for_timeout(500)
            checa(tag + "A5 painel abre em tela cheia", pg.evaluate("() => document.querySelector('[data-lista]').classList.contains('painel--aberto')"))
            pg.keyboard.press("Escape")
        # vazio
        pg.goto(BASE + "/imoveis?quartos=4&caract=na-planta", wait_until="load"); pg.wait_for_timeout(1000)
        acoes = pg.evaluate("() => document.querySelectorAll('.vazio a.btn').length")
        checa(tag + "A5 estado vazio oferece ≥ 1 ação", acoes >= 1, str(acoes))
        # ---- ficha
        pg.goto(BASE + "/imovel/1058", wait_until="load"); pg.wait_for_timeout(2200)
        ids = pg.evaluate("() => [...document.querySelectorAll('main [id]')].map(e => e.id).filter(i => ['fotos','detalhes','caracteristicas','regiao','financiamento','parecidos'].includes(i))")
        ordem = ["fotos", "detalhes", "caracteristicas", "regiao", "financiamento", "parecidos"]
        checa(tag + "A6 ordem das seções da ficha", ids == [i for i in ordem if i in ids] and len(ids) >= 4, str(ids))
        if not movel:
            lat = pg.evaluate("() => getComputedStyle(document.querySelector('.lateral')).position")
            fotos = pg.evaluate("() => document.querySelectorAll('.galeria-grade .g-item').length")
            checa(tag + "A6 mosaico 1+4 e coluna de contato sticky", lat == "sticky" and fotos == 5, f"{lat} {fotos}")
            pg.click("[data-abrir-visor='0']"); pg.wait_for_timeout(2500)
            tem = pg.evaluate("() => ({ mini: !!document.querySelector('.pswp__miniaturas'), cont: !!document.querySelector('.pswp__counter'), leg: !!document.querySelector('.pswp__legenda') })")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
            checa(tag + "A6 visor com contador, miniaturas e legenda", all(tem.values()), str(tem))
        else:
            pg.mouse.wheel(0, 1400); pg.wait_for_timeout(800)
            bf = pg.evaluate("() => { const b = document.querySelector('[data-barra-fixa]').getBoundingClientRect(); const c = document.querySelector('#cc-main .cm')?.getBoundingClientRect(); return { h: b.height, fundo: b.bottom, cookie_top: c ? c.top : 9999, vis: document.querySelector('[data-barra-fixa]').classList.contains('visivel') }; }")
            checa(tag + "A6 barra fixa 64px visível acima do aviso de cookies", bf["vis"] and bf["h"] == 64 and bf["fundo"] <= bf["cookie_top"] + 1, str(bf))
        sem = pg.evaluate("() => document.documentElement.scrollWidth > document.documentElement.clientWidth")
        checa(tag + "A6 sem rolagem horizontal na ficha", not sem)
        # privacidade na ficha: sem rua/número no texto visível
        texto = pg.evaluate("() => document.body.innerText")
        import re
        checa(tag + "A6 nenhum 'Rua/Avenida + número' na ficha", re.search(r"\b(?:Rua|Avenida|Av\.)\s+[A-ZÀ-Ý][^,.\n]{1,40},?\s*\d{1,5}\b", texto) is None)
        ctx.close()
    nav.close()

falhas = [r for r in resultados if not r[1]]
print(f"\n{len(resultados) - len(falhas)}/{len(resultados)} critérios passaram")
sys.exit(1 if falhas else 0)
