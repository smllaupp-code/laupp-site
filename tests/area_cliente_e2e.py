"""E2E da área do cliente na prévia (modo teste: o link aparece na tela). Uso: python -I tests/area_cliente_e2e.py <base>"""
import sys, time
from playwright.sync_api import sync_playwright
B = sys.argv[1]
with sync_playwright() as p:
    n = p.chromium.launch(headless=True)
    pg = n.new_page()
    pg.goto(B + '/area-do-cliente'); pg.fill('input[name=email]', 'teste.prévia@example.com'.replace('é', 'e'))
    pg.click('text=Receber link de acesso'); pg.wait_for_load_state('load')
    link = pg.locator('.aviso-teste a').get_attribute('href'); print('link na tela:', bool(link))
    pg.goto(B + link); pg.wait_for_load_state('load'); print('logado:', pg.locator('text=Conectado como').count() == 1)
    ck = [c for c in pg.context.cookies() if c['name'] == 'laupp_sessao'][0]; print('cookie HttpOnly/Secure/SameSite:', ck['httpOnly'], ck['secure'], ck['sameSite'])
    pg.fill('input[name=url]', '/imoveis?bairro=aviacao'); pg.fill('input[name=nome]', 'Aviação'); pg.click('text=Salvar busca'); pg.wait_for_load_state('load')
    print('busca salva:', pg.locator('.buscas-salvas a', has_text='Aviação').count())
    pg.goto(B + link); print('link reusado bloqueado:', 'vencido' in pg.content())
    r = pg.request.post(B + '/api/cliente/dados', form={'op': 'alertas'}, headers={'origin': 'https://evil.example'}); print('CSRF bloqueado:', r.status == 403)
    print('noindex:', 'noindex' in pg.locator('meta[name=robots]').get_attribute('content'))
    pg.check('input[name=confirmo]'); pg.click('text=Excluir conta'); pg.wait_for_load_state('load'); print('excluída:', 'excluídos' in pg.content())
    n.close()
