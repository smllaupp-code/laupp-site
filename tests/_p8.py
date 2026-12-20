import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

# ---- componente da faixa cinza de migalha
open('components/Migalha.astro', 'w', encoding='utf8').write('''---
// Faixa cinza de migalha (padrão das páginas internas da referência): "Início / Página".
interface Props { itens: { nome: string; href?: string }[] }
const { itens } = Astro.props;
---
<div class="faixa-migalha">
  <div class="conteiner">
    <nav aria-label="Você está em">
      <ol class="trilha">
        <li><a href="/">Início</a></li>
        {itens.map((i, n) => (
          <>
            <li aria-hidden="true">/</li>
            {i.href && n < itens.length - 1 ? <li><a href={i.href}>{i.nome}</a></li> : <li aria-current="page">{i.nome}</li>}
          </>
        ))}
      </ol>
    </nav>
  </div>
</div>
''')

def corpo(p, novo, extra_import=None, extra_front=None):
    s = open(p, encoding='utf8').read()
    i = s.index('>\n', s.index('<Base')) + 2          # fim da tag de abertura do Base
    j = s.rindex('</Base>')
    s = s[:i] + novo + s[j:]
    if extra_import:
        s = s.replace("import Base from '../layouts/Base.astro';", "import Base from '../layouts/Base.astro';\n" + extra_import, 1)
    if extra_front:
        k = s.index('\n---\n', 4)
        s = s[:k] + '\n' + extra_front + s[k:]
    open(p, 'w', encoding='utf8').write(s)

ICO_ZAP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.2-2.2l.8-1-1-2z"/></svg>'
ICO_TEL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>'
ICO_REL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
ICO_PIN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>'

# ---- CONTATO
corpo('pages/contato.astro', '''  <Migalha itens={[{ nome: 'Contato' }]} />
  <div class="conteiner pagina-interna">
    <h2 class="titulo-centro">Fale com o corretor e descubra as melhores oportunidades da região</h2>
    <div class="cartoes3">
      <section class="cartao-cp" aria-labelledby="form-titulo" id="contato">
        <h3 id="form-titulo">Fale comigo</h3>
        <FormLead contexto="contato" enviado={enviado} botao="Enviar mensagem" />
      </section>
      <section class="cartao-cp cartao-cp--ouro" aria-labelledby="canais-titulo">
        <h3 id="canais-titulo">Canais de atendimento</h3>
        <ul>
          <li>''' + ICO_ZAP + '''{zap ? <a href={zap} rel="noopener noreferrer" target="_blank">WhatsApp {MARCA.telefoneVisivel}</a> : <span>WhatsApp {MARCA.telefoneVisivel}</span>}</li>
          <li>''' + ICO_TEL + '''<a href={MARCA.telefoneLink}>{MARCA.telefoneVisivel}</a></li>
          <li>''' + ICO_REL + '''<span>{MARCA.horario}</span></li>
          <li>''' + ICO_PIN + '''<span>Praia Grande/SP · CRECI-SP {MARCA.creci}</span></li>
        </ul>
        <h3>Redes sociais</h3>
        <p>Nos acompanhe nas redes sociais</p>
        <div class="redes-linha">
          <a href={MARCA.instagram} rel="noopener noreferrer" target="_blank" aria-label="Instagram"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/></svg></a>
          <a href={MARCA.facebook} rel="noopener noreferrer" target="_blank" aria-label="Facebook"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/></svg></a>
          <a href={MARCA.youtube} rel="noopener noreferrer" target="_blank" aria-label="YouTube"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.5 9.5v5l4.2-2.5z"/></svg></a>
        </div>
      </section>
      <section class="cartao-cp" aria-labelledby="area-titulo">
        <h3 id="area-titulo">Área de atendimento</h3>
        <p>Atendo pessoalmente em toda Praia Grande/SP: Canto do Forte, Guilhermina, Aviação, Vila Caiçara, Ocian, Tupi, Boqueirão, Maracanã e demais bairros da orla.</p>
        <p>O endereço exato de cada imóvel é informado no agendamento da visita.</p>
        <a class="btn btn-borda" href="/sobre">Quem é o corretor</a>
      </section>
    </div>
  </div>
''', "import Migalha from '../components/Migalha.astro';")

# ---- ANUNCIAR
corpo('pages/anunciar.astro', '''  <Migalha itens={[{ nome: 'Anunciar seu imóvel' }]} />
  <div class="conteiner pagina-interna">
    <h2 class="titulo-centro">Como funciona?</h2>
    <ol class="passos3">
      <li><span class="num">01</span><p>Preencha o formulário abaixo com os dados do seu imóvel (sem o endereço exato: ele é combinado na conversa).</p></li>
      <li><span class="num">02</span><p>O corretor liga ou chama no WhatsApp para entender o imóvel e marcar a visita de avaliação.</p></li>
      <li><span class="num">03</span><p>Com o seu OK, o imóvel é anunciado com fotos e acompanhamento até a escritura.</p></li>
    </ol>
    <h2 class="titulo-centro">Benefícios que oferecemos</h2>
    <div class="beneficios3">
      <div class="cartao-cp"><h3>Avaliação gratuita</h3><p>Valor de mercado do imóvel, com base em vendas e anúncios reais da região.</p></div>
      <div class="cartao-cp"><h3>Anúncio com fotos reais</h3><p>Fotos conferidas, ficha completa e divulgação nos portais e nas redes.</p></div>
      <div class="cartao-cp"><h3>Atendimento direto</h3><p>Quem fala com você é o corretor que mostra o imóvel e acompanha a negociação.</p></div>
    </div>
    <section class="form-anunciar" aria-labelledby="form-titulo" id="contato">
      <h2 class="titulo-centro" id="form-titulo">Anunciar seu imóvel</h2>
      <FormLead contexto="captacao" enviado={enviado} botao="Quero anunciar" mensagem="Olá, quero anunciar meu imóvel em Praia Grande.">
        <Fragment slot="extras">
          <label class="campo">Quer vender ou alugar?
            <select name="negocio">
              <option value="vender">Vender</option>
              <option value="alugar">Alugar</option>
              <option value="vender ou alugar">Vender ou alugar</option>
            </select>
          </label>
          <label class="campo">Tipo do imóvel
            <select name="tipo_imovel">
              {TIPOS.map((t) => <option value={t}>{t}</option>)}
            </select>
          </label>
          <label class="campo">Quartos
            <select name="quartos">
              <option value="">Escolha</option>
              {['Kitnet / studio', '1', '2', '3', '4 ou mais'].map((q) => <option value={q}>{q}</option>)}
            </select>
          </label>
          <label class="campo">Valor pretendido (opcional)
            <input name="valor" type="text" inputmode="numeric" maxlength="30" placeholder="Ex.: R$ 450 mil" />
          </label>
          <label class="campo">Cidade
            <input type="text" value="Praia Grande" disabled />
          </label>
          <label class="campo">Bairro
            <select name="bairro_interesse">
              <option value="">Escolha o bairro</option>
              {bairros.map((b) => <option value={b.nome}>{b.nome}</option>)}
              <option value="outro">Outro bairro</option>
            </select>
          </label>
        </Fragment>
      </FormLead>
    </section>
  </div>
''', "import Migalha from '../components/Migalha.astro';")

# ---- FAVORITOS e COMPARAR e PRIVACIDADE: faixa cinza
for p, nome, imp in (('pages/favoritos.astro', 'Favoritos', 1), ('pages/comparar.astro', 'Comparar imóveis', 1), ('pages/privacidade.astro', 'Política de privacidade', 1)):
    s = open(p, encoding='utf8').read()
    s = s.replace("import Base from '../layouts/Base.astro';", "import Base from '../layouts/Base.astro';\nimport Migalha from '../components/Migalha.astro';", 1)
    i = s.index('>\n', s.index('<Base')) + 2
    s = s[:i] + "  <Migalha itens={[{ nome: '%s' }]} />\n" % nome + s[i:]
    open(p, 'w', encoding='utf8').write(s)
print('ok')
