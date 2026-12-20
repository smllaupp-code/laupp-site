import os
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')
p = 'layouts/Base.astro'
s = open(p, encoding='utf8').read()
a = s.index('    <footer class="rodape">')
b = s.index('    </footer>') + len('    </footer>')
novo = '''    <footer class="rodape">
      <div class="conteiner rodape-in">
        <div class="rodape-col rodape-marca">
          <img class="rodape-logo" src="/v/logo-areia.a4ffb4aade.webp" width="670" height="123" alt="Samuel Laupp, corretor de imóveis" loading="lazy" />
          <span>Corretor especialista em imóveis à venda em Praia Grande, SP.</span>
        </div>
        <nav class="rodape-col" aria-label="O corretor">
          <span class="rodape-tit">O CORRETOR</span>
          <a href="/sobre">Quem sou</a>
          <a href="/contato">Fale comigo</a>
          <a href="/privacidade">Política de privacidade</a>
          <a href="/blog">Blog</a>
        </nav>
        <nav class="rodape-col" aria-label="Imóveis">
          <span class="rodape-tit">IMÓVEIS</span>
          <a href="/imoveis?negocio=comprar">Imóveis para comprar</a>
          <a href="/imoveis/frente-mar">Frente mar</a>
          <a href="/imoveis/vista-mar">Vista mar</a>
        </nav>
        <nav class="rodape-col" aria-label="Cliente">
          <span class="rodape-tit">CLIENTE</span>
          <a href="/anunciar">Anunciar seu imóvel</a>
          <a href="/favoritos">Favoritos</a>
          <a href="/contato">Fale com o corretor</a>
        </nav>
        <div class="rodape-col">
          <span class="rodape-tit">ATENDIMENTO</span>
          {zapGeral && <a href={zapGeral} rel="noopener noreferrer" target="_blank">WhatsApp</a>}
          <a href={MARCA.telefoneLink}>{MARCA.telefoneVisivel}</a>
          <span>{MARCA.horario} · Praia Grande/SP</span>
          <span class="rodape-tit rodape-redes-tit">REDES SOCIAIS</span>
          <ul class="rodape-redes">
            <li><a href={MARCA.instagram} rel="noopener noreferrer" target="_blank" aria-label="Instagram @samuellaupp"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".6"/></svg></a></li>
            <li><a href={MARCA.facebook} rel="noopener noreferrer" target="_blank" aria-label="Facebook"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/></svg></a></li>
            <li><a href={MARCA.tiktok} rel="noopener noreferrer" target="_blank" aria-label="TikTok"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.6 2 4 4.5 4.2"/></svg></a></li>
            <li><a href={MARCA.youtube} rel="noopener noreferrer" target="_blank" aria-label="YouTube"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.5 9.5v5l4.2-2.5z"/></svg></a></li>
          </ul>
        </div>
      </div>
      <div class="conteiner">
        <p class="rodape-base">© {ano} | {MARCA.nome} | CRECI-SP {MARCA.creci} · <a href="/privacidade">Privacidade</a>{(ga4 || cookieDemo) && <> · <a href="#" data-cc="show-preferencesModal">Preferências de cookies</a></>} · O endereço exato dos imóveis é informado no agendamento da visita.</p>
      </div>
    </footer>'''
old = s[a:b]
i = old.find('<p class="rodape-base">')
print(old[i:i+420])
s = s[:a] + novo + s[b:]
open(p, 'w', encoding='utf8').write(s)
