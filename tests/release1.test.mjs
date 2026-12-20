// RELEASE 1 (27/11/2026): Fases B e C do PLANO_CONSERTO_SITE_2026-11-27 (LGPD, textos do Samuel, filtros, acessibilidade).
// Testes escritos ANTES das mudanças. Contratos de código-fonte + unidade (esbuild) + contraste WCAG calculado.
// Contrato no build: só roda se existir app/dist_teste_release1 (npx astro build --outDir dist_teste_release1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'node_modules', '.cache', 'testes');
mkdirSync(saida, { recursive: true });
const cf = { name: 'cf', setup(b) { b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'cf' })); b.onLoad({ filter: /.*/, namespace: 'cf' }, () => ({ contents: 'export const env = {};' })); } };
async function carregar(arquivo) {
  const destino = path.join(saida, `rel1_${path.basename(arquivo).replace(/\.(ts|js)$/, '')}.mjs`);
  await build({ entryPoints: [path.join(raiz, arquivo)], bundle: true, format: 'esm', platform: 'node', outfile: destino, logLevel: 'error', plugins: [cf], loader: { '.json': 'json' }, define: { 'import.meta.env.DEV': 'false' } });
  return import(`${pathToFileURL(destino).href}?t=${Date.now()}`);
}
const ler = (rel) => readFileSync(path.join(raiz, rel), 'utf-8');
/** Tira comentários (JS, CSS, HTML e {/* *\/} do Astro) para conferir só o que vai para a tela. */
const semComentarios = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

// ---------------------------------------------------------------- contraste WCAG 2.x
function lum(hex) {
  const h = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contraste(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
const NAVY = '#0e2a38', OURO = '#c1a075', BRANCO = '#ffffff', ERRO = '#a1261b', OK = '#1d6b3a';

// ================================================================ 0. B1 (regressão do /lancamentos)
const SELETORES_LANC = ['.lc-hero', '.lc-painel-filtros', '.lc-faixas', '.lc-dupla', '.lc-card', '.lc-ri', '.lc-faixa', '.lc-ficha', '.lc-cond', '.lc-bolso', '.lc-barra-cmp', '.lc-mapa', '.lci-card', '.lci-grade', '.lci-corpo', '.lci-tipos', '.lc-grade'];
test('B1: todos os seletores do /lancamentos que o OpenCode deu como "perdidos" existem no src (folhas lanc*.css ou <style>)', () => {
  const fontes = ['src/components/lanc/lanc.css', 'src/components/lanc/lanc_vitrine.css', 'src/components/lanc/lanc_conversao.css', 'src/styles/visual_cp2.css', 'src/styles/correcoes_1114.css', 'src/pages/lancamentos/index.astro'].map(ler).join('\n');
  for (const s of SELETORES_LANC) assert.ok(new RegExp(`${s.replace('.', '\\.')}(?![a-z0-9-])`).test(fontes), `${s} sumiu do src`);
});

const DIST = path.join(raiz, 'dist_teste_release1');
function cssDoBuild() {
  const out = [];
  const andar = (d) => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) andar(p); else if (f.endsWith('.css')) out.push(readFileSync(p, 'utf-8')); } };
  andar(DIST);
  return out.join('\n');
}
test('B1 (build): cada seletor do /lancamentos está no CSS gerado', { skip: !existsSync(DIST) && 'sem dist_teste_release1' }, () => {
  const css = cssDoBuild();
  for (const s of SELETORES_LANC) assert.ok(css.includes(s), `${s} não está no CSS do build`);
});

// ================================================================ 1. LGPD
const base = { nome: 'Maria Teste', telefone: '13999998888' };
test('LGPD: lançamento, ficha do CRM e Palazzo (contexto lancamento:*) SEM aceite = recusado com mensagem clara', async () => {
  const { validarLead } = await carregar('src/lib/lead.ts');
  for (const contexto of ['lancamento:porto-marina', 'lancamento:residencial-x-crm', 'lancamento:palazzo']) {
    const r = validarLead({ ...base, contexto });
    assert.equal(r.ok, false, contexto);
    assert.equal(r.robo, false);
    assert.match(r.mensagem, /autoriza|aceite|LGPD/i);
    assert.equal(validarLead({ ...base, contexto, lgpd: 'nao' }).ok, false, `${contexto}: valor diferente de "sim"`);
  }
});
test('LGPD: com aceite (lgpd=sim) o lead de lançamento passa como hoje; venda continua exigindo; contato/imóvel não mudam', async () => {
  const { validarLead } = await carregar('src/lib/lead.ts');
  for (const contexto of ['lancamento:porto-marina', 'lancamento:palazzo']) {
    const r = validarLead({ ...base, contexto, lgpd: 'sim' });
    assert.equal(r.ok, true, contexto);
    assert.equal(r.lead.contexto, contexto);
  }
  assert.equal(validarLead({ ...base, contexto: 'captacao:venda' }).ok, false);
  assert.equal(validarLead({ ...base, contexto: 'captacao:venda', lgpd: 'sim' }).ok, true);
  for (const contexto of ['contato', 'imovel', 'bairro:boqueirao', 'aviso-busca', 'perfil']) assert.equal(validarLead({ ...base, contexto }).ok, true, contexto);
});
test('LGPD: os 3 formulários com a caixa usam contexto lancamento:* e o site.js confere a caixa antes de enviar', () => {
  for (const f of ['src/pages/lancamentos/[slug].astro', 'src/pages/lancamentos/ficha/[slug].astro', 'src/pages/palazzo.astro']) {
    const t = ler(f);
    assert.match(t, /contexto=\{?[`"]lancamento:/, f);
    assert.match(t, /name="lgpd" value="sim" required/, f);
  }
  const js = ler('public/js/site.js');
  assert.match(js, /lgpd/, 'site.js não confere o aceite');
  assert.match(js, /\.checked/, 'site.js não lê a caixa marcada');
});

// ================================================================ 2. textos (regras do Samuel)
test('Textos: "Quero este apartamento" (nunca o "Quero este" solto) no /lancamentos, ficha e cartão', () => {
  for (const f of ['src/components/lanc/CardLanc.astro', 'src/pages/lancamentos/[slug].astro', 'src/pages/lancamentos/ficha/[slug].astro']) {
    const t = ler(f);
    assert.ok(!/>Quero este</.test(t), `${f}: "Quero este" sem "apartamento"`);
    assert.match(t, />Quero este apartamento</, f);
  }
});
test('Textos: mensagem de WhatsApp do lançamento nunca diz "tipologia" e cita "apartamento"', async () => {
  const lanc = await carregar('src/lib/lanc.ts');
  for (const l of lanc.LANCS) {
    for (const t of lanc.tipologias(l)) {
      const m = lanc.msgLanc(l, t);
      assert.ok(!/tipologia/i.test(m), m);
      assert.match(m, /apartamento/);
    }
  }
});
test('Textos: nada de "tipologia" visível em /lancamentos (páginas, cartão e script da lista)', () => {
  for (const f of ['src/pages/lancamentos/index.astro', 'src/pages/lancamentos/[slug].astro', 'src/pages/lancamentos/ficha/[slug].astro', 'src/components/lanc/CardLanc.astro', 'src/scripts/lanc_lista.ts', 'src/pages/palazzo.astro']) {
    const visivel = semComentarios(ler(f));
    // o que conta é texto entre tags ou entre aspas que vai para a tela; identificadores de código (g.tipologias, Tipologia) não aparecem
    const textos = [...visivel.matchAll(/>([^<>{}]*)</g), ...visivel.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4] ?? '');
    for (const x of textos) assert.ok(!/tipologia/i.test(x.replace(/\$\{[^}]*\}/g, '')), `${f}: "${x.trim().slice(0, 80)}"`);
  }
});
test('Textos: "dormitório(s)" fora do filtro e da lista de lançamentos (vira "quarto(s)")', () => {
  for (const f of ['src/pages/lancamentos/index.astro', 'src/scripts/lanc_lista.ts', 'src/components/lanc/CardLanc.astro']) {
    const t = semComentarios(ler(f));
    assert.ok(!/dormit[óo]rio/i.test(t), f);
  }
});
test('Textos: R.I. explicado ("Registro de incorporação") onde aparece para o cliente', async () => {
  const lanc = await carregar('src/lib/lanc.ts');
  assert.equal(lanc.riVisivel('250.768'), 'Registro de incorporação 250.768');
  assert.equal(lanc.riVisivel('R.I. R.01/9.000'), 'Registro de incorporação R.01/9.000');
  assert.equal(lanc.riVisivel(''), '');
  assert.equal(lanc.riVisivel(null), '');
  for (const f of ['src/components/lanc/CardLanc.astro', 'src/pages/lancamentos/index.astro', 'src/pages/lancamentos/[slug].astro', 'src/pages/lancamentos/ficha/[slug].astro']) {
    assert.match(ler(f), /riVisivel\(/, `${f}: R.I. sem explicação`);
  }
  assert.match(ler('src/scripts/lanc_lista.ts'), /Registro de incorporação/);
  assert.ok(!/'R\.I\.'/.test(ler('src/pages/lancamentos/comparar.astro')), 'comparar: linha "R.I." sem explicação');
});
test('Textos: construtora sem repetir a palavra ("Credlar Construtora", nunca "Construtora Credlar Construtora")', async () => {
  const { construtoraTexto: t } = await carregar('src/lib/lanc_grupos.ts');
  assert.equal(t('Credlar Construtora'), 'Credlar Construtora');
  assert.equal(t('CDC Construtora'), 'CDC Construtora');
  assert.equal(t('Arjonas Construtora'), 'Arjonas Construtora');
  assert.equal(t('GMV Incorporadora'), 'Construtora GMV Incorporadora'); // pendente: decisão anterior (lanc_upgrade) mantém o prefixo
  assert.equal(t('Construtora Martino'), 'Construtora Martino');
  assert.equal(t('MEC Empreendimentos'), 'Construtora MEC Empreendimentos');
});
test('Textos: uma voz só no topo e no menu ("Fale comigo"/WhatsApp, aba "Sobre"); "Quem cuida da sua compra" fica; foto do Samuel só em /sobre', () => {
  const b = ler('src/layouts/Base.astro');
  assert.ok(!/Fale conosco/.test(semComentarios(b)), 'Base: "Fale conosco"');
  assert.ok(!/Quem é o Samuel/.test(b), 'Base: "Quem é o Samuel"');
  // 28/11/2026 (Samuel): a foto sai da home e vai para a aba "Sobre" (menu do topo e da gaveta).
  assert.match(b, /<a href="\/sobre"[^>]*>Sobre<\/a>/);
  const h = ler('src/pages/index.astro');
  assert.ok(!/samuel-laupp-corretor/.test(h), 'home: a foto do Samuel saiu da página principal');
  assert.match(ler('src/pages/sobre.astro'), /samuel-laupp-corretor/, '/sobre mantém a foto');
  assert.ok(!/Conhecer o Samuel/.test(h), 'home: "Conhecer o Samuel"');
  assert.ok(!/Respondemos/.test(h), 'home: "Respondemos"');
  assert.match(h, /Quem cuida da sua compra/, 'o bloco do Samuel FICA (decisão dele)');
});
test('Textos: CRECI só no rodapé (topo, home e cartão do anúncio sem o número)', () => {
  const b = ler('src/layouts/Base.astro');
  const inicioRodape = b.indexOf('<footer');
  const antes = b.slice(0, inicioRodape);
  assert.ok(!/MARCA\.creci/.test(antes), 'Base: CRECI antes do rodapé');
  assert.match(b.slice(inicioRodape), /MARCA\.creci/);
  assert.ok(!/creci/i.test(semComentarios(ler('src/pages/index.astro'))), 'home com CRECI');
  const anuncio = ler('src/pages/imovel/[slug].astro').replace(/<div class="so-impressao"[\s\S]*?<\/div>/, ''); // cabeçalho só de impressão
  assert.ok(!/MARCA\.creci/.test(anuncio), 'anúncio com CRECI fora da impressão');
});
test('Textos: "Semi detached" vira "Casa geminada" (rótulo e endereço); URL antiga 301 para a nova', async () => {
  const f = await carregar('src/lib/formatar.ts');
  assert.equal(f.rotuloCategoria('SEMI_DETACHED'), 'Casa geminada');
  assert.equal(f.slugificar(f.rotuloCategoria('SEMI_DETACHED')), 'casa-geminada');
  const r = await carregar('src/lib/redirecionamentos.ts');
  assert.equal(r.destinoTipoAntigo(new URL('https://laupp.com.br/imoveis?tipo=semi-detached')), '/imoveis?tipo=casa-geminada');
  assert.equal(r.destinoTipoAntigo(new URL('https://laupp.com.br/imoveis?tipo=kitnet,semi-detached&bairro=boqueirao')), '/imoveis?tipo=kitnet,casa-geminada&bairro=boqueirao');
  assert.equal(r.destinoTipoAntigo(new URL('https://laupp.com.br/imoveis?tipo=kitnet')), undefined);
  assert.equal(r.destinoTipoAntigo(new URL('https://laupp.com.br/imoveis')), undefined);
  const mw = ler('src/middleware.ts');
  assert.match(mw, /destinoTipoAntigo\(url\)/);
  assert.match(mw, /status: 301[^\n]*destinoTipo|destinoTipo[\s\S]{0,200}status: 301/);
});
test('Textos: confirmação do formulário em primeira pessoa, sem prometer prazo', () => {
  for (const f of ['src/components/FormLead.astro', 'src/pages/api/lead.ts']) {
    const t = ler(f);
    assert.ok(!/Recebemos seu contato/.test(t), `${f}: "Recebemos"`);
    assert.ok(!/O corretor vai falar/.test(t), `${f}: terceira pessoa`);
    assert.match(t, /Recebi seu contato/);
  }
});
test('Textos: título com marca nunca termina em reticência (corta na palavra/antes dos dois-pontos)', async () => {
  const seo = await carregar('src/lib/seo.ts');
  const t = seo.tituloComMarca('Lançamentos em Praia Grande 2026 a 2029: tabelas das construtoras');
  assert.equal(t, 'Lançamentos em Praia Grande 2026 a 2029 | Samuel Laupp');
  const longos = ['Residencial Jardim das Flores Imperiais do Atlântico Sul, Praia Grande: tabela conferida', 'Apartamentos de alto padrão com vista para o mar e varanda gourmet na orla de Praia Grande'];
  for (const x of longos) {
    const r = seo.tituloComMarca(x);
    assert.ok(!r.includes('…'), r);
    assert.ok(r.length <= 60, `${r} (${r.length})`);
    assert.ok(!/\s(de|da|das|do|dos|e|a|o|em|no|na|com|para|por)$/i.test(r.replace(/ \|.*$/, '')), `termina em palavra solta: ${r}`);
  }
  // os títulos que já cabem não mudam
  assert.equal(seo.tituloComMarca('Imóveis em Praia Grande'), 'Imóveis em Praia Grande: fotos e preços | Samuel Laupp');
});
test('Textos: título de cada lançamento "Residencial X, Praia Grande: tabela conferida"; contador do topo = tudo o que a página lista', () => {
  assert.match(ler('src/pages/lancamentos/[slug].astro'), /const titulo = `\$\{l\.nome\}, Praia Grande: tabela conferida`/);
  const lista = ler('src/pages/lancamentos/index.astro');
  assert.match(lista, /const totalLista = itens\.length \+ grupos\.length/);
  assert.match(lista, /<strong>\{totalLista\}<\/strong>/);
  assert.ok(!/<strong>\{itens\.length\}<\/strong>lançamentos/.test(lista), 'topo ainda conta só os fixos');
});
test('Textos: "4.700" e "Radar" fora de tudo que vai para a tela', () => {
  for (const f of ['src/layouts/Base.astro', 'src/pages/index.astro', 'src/components/BuscaHero.astro', 'src/components/PaginaLista.astro', 'src/pages/lancamentos/index.astro']) {
    const t = semComentarios(ler(f));
    assert.ok(!/4\.700/.test(t), `${f}: 4.700`);
    assert.ok(!/Radar/.test(t), `${f}: Radar`);
  }
});

// ================================================================ 3. números da home rotulados
test('Home: o botão da busca diz "imóveis prontos" (o total exclui lançamentos), no HTML e no script que recalcula', () => {
  assert.match(ler('src/components/BuscaHero.astro'), /Ver \$\{total\} imóveis prontos/);
  assert.match(ler('src/scripts/busca_util.ts'), /imóveis prontos/);
});

// ================================================================ 4. filtros do /imoveis
test('Filtros: sem "Cidades" (1 opção) e sem ordenação repetida; rótulos claros de ar e parcelamento', async () => {
  const p = ler('src/components/PaginaLista.astro');
  assert.ok(!/Cidades/.test(p), '"Cidades" continua');
  assert.ok(!/Mais relevantes/.test(p) && !/Relevância \(mar primeiro\)/.test(p), 'ordenação duplicada');
  assert.match(p, /\['recentes', 'Mais recentes'\]/);
  const { CARACTERISTICAS } = await carregar('src/lib/filtros.ts');
  const rot = (k) => CARACTERISTICAS.find((c) => c.chave === k)?.rotulo;
  assert.equal(rot('parcelamento'), 'Parcelamento');
  assert.equal(rot('infra-ar'), 'Pronto para ar-condicionado');
  assert.equal(rot('ar-condicionado'), 'Ar-condicionado');
  assert.ok(!CARACTERISTICAS.some((c) => /^Infra/i.test(c.rotulo)));
  // ordem 'relevancia' continua aceita na URL (links antigos), só sai do menu
  const f = await carregar('src/lib/filtros.ts');
  assert.equal(f.lerFiltros(new URLSearchParams('ordem=relevancia')).ordem, 'relevancia');
});

// ================================================================ 5. acessibilidade e contraste
test('A11y (a): botão Buscar do painel sem opacidade no PC; navy sobre ouro >= 4,5:1', () => {
  assert.ok(!/button\[type='submit'\]\s*\{\s*opacity/.test(ler('src/styles/auditoria_0911.css')));
  assert.ok(contraste(NAVY, OURO) >= 4.5, contraste(NAVY, OURO).toFixed(2));
});
test('A11y (b): abas do blog com anel de foco visível no rótulo quando o rádio recebe foco pelo teclado', () => {
  const t = ler('src/styles/v5cp2.css');
  assert.match(t, /#aba-dest:focus-visible ~ label\[for='aba-dest'\][^{]*#aba-rec:focus-visible ~ label\[for='aba-rec'\]\s*\{[^}]*outline:\s*3px solid/);
});
test('A11y (c): faixa de parceiros pausa por botão (teclado/toque), por foco e com movimento reduzido; texto >= 4,5:1', () => {
  const t = ler('src/components/FaixaParceiros.astro');
  assert.match(t, /<button type="button"[^>]*aria-pressed="false"/);
  assert.match(t, /:focus-within[^{]*\{[^}]*animation-play-state: paused/);
  assert.match(t, /\.faixa-parc--pausada[^{]*\{[^}]*animation-play-state: paused/);
  assert.match(t, /prefers-reduced-motion: reduce/);
  assert.ok(!/rgba\(14, 42, 56, 0\.55\)/.test(t), 'cor antiga (3,57:1)');
  const cor = /\.faixa-parc__lista li \{[^}]*color: (#[0-9a-f]{6})/i.exec(t)?.[1];
  assert.ok(cor, 'cor do texto da faixa não é hexadecimal sólida');
  assert.ok(contraste(cor, BRANCO) >= 4.5, `${cor}: ${contraste(cor, BRANCO).toFixed(2)}`);
});
test('A11y (d): branco sobre ouro corrigido na origem (v5cp2) e aviso do formulário com fundo próprio', () => {
  const css = ler('src/styles/v5cp2.css');
  for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const bloco = m[2];
    if (/background:\s*var\(--cp-ouro\)/.test(bloco)) assert.ok(!/(^|;)\s*color:\s*var\(--branco\)/.test(bloco), `branco sobre ouro: ${m[1].trim()}`);
  }
  assert.match(css, /\.nao-achou h2, \.nao-achou p \{ color: var\(--navy\); \}/);
  assert.ok(contraste(NAVY, OURO) >= 4.5);
  assert.match(ler('src/styles/site.css'), /\.aviso-form\.erro, \.aviso-form\.ok \{[^}]*background: #fff/);
  assert.ok(contraste(ERRO, BRANCO) >= 4.5 && contraste(OK, BRANCO) >= 4.5);
  // hover: o link do crédito (sobre navy) herda a cor clara em vez do dourado escuro global (#8a6a2e sobre navy = 3,0:1)
  assert.match(ler('src/styles/home_lancamentos.css'), /\.cred-n a:hover, \.cred-n a:focus-visible \{[^}]*color: inherit/);
  assert.ok(contraste('#8a6a2e', NAVY) < 4.5);
});
test('A11y (e): cartão de imóvel com um só foco (sem tabindex no trilho); link da foto do lançamento fora do teclado', () => {
  assert.ok(!/tabindex="0"/.test(ler('src/components/CardImovel.astro')));
  assert.match(ler('src/components/lanc/CardLanc.astro'), /class="lc-foto"[^>]*tabindex="-1" aria-hidden="true"/);
});
test('A11y (f): combos sem aria-haspopup="listbox" falso; erro do formulário com aria-invalid + aria-describedby', () => {
  for (const f of ['src/components/BuscaHero.astro', 'src/components/PaginaLista.astro']) assert.ok(!/aria-haspopup="listbox"/.test(ler(f)), f);
  const js = ler('public/js/site.js');
  assert.match(js, /setAttribute\('aria-invalid', 'true'\)/);
  assert.match(js, /aria-describedby/);
  assert.match(js, /removeAttribute\('aria-invalid'\)/);
  assert.match(ler('src/components/FormLead.astro'), /id=\{`\$\{id\}-aviso`\}/);
  assert.match(ler('src/layouts/Base.astro'), /\/js\/site\.js\?v=20261127r1/, 'versão do site.js não mudou (cache do navegador)');
});
test('A11y (g/h): <main tabindex="-1"> para o "Pular"; variantes de design só fora da produção', () => {
  const b = ler('src/layouts/Base.astro');
  assert.match(b, /<main id="conteudo" tabindex="-1">/);
  assert.match(b, /cfg\.ambiente !== 'producao' && <script is:inline src="\/variantes\/carregar\.js"><\/script>/);
});
test('A11y (i): alt vazio só em imagem decorativa (lista fechada, conferida)', () => {
  const permitidos = {
    'src/components/lanc/CardLanc.astro': 0, // 19/12 (meta alt em 100%): a foto agora tem alt descritivo, dentro do link aria-hidden
    'src/pages/lancamentos/index.astro': 1, // foto de fundo do topo (o H1 diz o que é)
  };
  for (const [f, n] of Object.entries(permitidos)) assert.equal((ler(f).match(/alt=""/g) ?? []).length, n, f);
  // link só com imagem de alt vazio = link sem nome: na tabela de comparar ele sai do teclado e do leitor (o nome vem ao lado)
  const cmp = ler('src/pages/lancamentos/comparar.astro');
  assert.ok(!/<a href=\{l\.href\}><img[^>]*alt=""/.test(cmp), 'comparar: link de imagem sem nome');
  assert.equal((cmp.match(/<a href=\{l\.href\} tabindex="-1" aria-hidden="true"><img/g) ?? []).length, 2);
});
