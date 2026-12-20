import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')
p = 'components/PaginaLista.astro'
s = open(p, encoding='utf8').read()

# ---------- 1) bloco do topo (migalha + H1) vai para dentro da coluna de resultados
a = s.index('  <div class="conteiner pagina-topo">')
b = s.index('  {!portal && <ErroAmigavel />}')
topo = s[a:b].rstrip() + '\n'
topo_interno = topo.replace('<div class="conteiner pagina-topo">', '<div class="pagina-topo pagina-topo--lista">', 1)
topo_externo = '  {\n    !portal && (\n' + topo + '    )\n  }\n'
s = s[:a] + topo_externo + '\n' + s[b:]
# H1 com "Imóveis" em maiúscula (padrão da referência)
s = s.replace("`${total} ${substantivo.charAt(0).toLowerCase()}${substantivo.slice(1)} ${partesTitulo.slice(1).join(' ')}`.trim()", "`${total} ${substantivo} ${partesTitulo.slice(1).join(' ')}`.trim()")
s = s.replace("const substantivo = nomeTipo ? (total === 1 ? nomeTipo : `${nomeTipo}s`) : total === 1 ? 'imóvel' : 'imóveis';", "const substantivo = nomeTipo ? (total === 1 ? nomeTipo : `${nomeTipo}s`) : total === 1 ? 'Imóvel' : 'Imóveis';")

# ---------- 2) painel de filtros 1:1
pa = s.index('        <section class="painel" id="painel-filtros"')
pb = s.index('        </section>', pa) + len('        </section>')
painel = '''        <section class="painel" id="painel-filtros" data-painel aria-label="Filtros da busca">
          <form class="filtros" id="form-filtros" action="/imoveis" method="get" data-form-filtros>
            <div class="painel-topo">
              <h2 class="painel-tit">Filtros</h2>
              <button type="button" class="painel-fechar" data-fechar-painel aria-label="Fechar filtros"><Icone nome="fechar" tamanho={24} traco={1.8} /></button>
            </div>
            {f.mar && <input type="hidden" name="mar" value={f.mar} />}
            <input type="hidden" name="visao" value={visao === 'grade' ? '' : visao} disabled={visao === 'grade'} data-campo-visao />

            <div class="grupo grupo--negocio">
              <div class="seg seg--negocio" role="radiogroup" aria-label="Negócio">
                <label><input type="radio" name="negocio" value="comprar" checked={f.negocio !== 'alugar'} /><span>Comprar</span></label>
                <label><input type="radio" name="negocio" value="alugar" checked={f.negocio === 'alugar'} /><span>Alugar</span></label>
              </div>
            </div>

            <div class="grupo">
              <span class="grupo-tit" id="rot-cidade">Cidades</span>
              <select class="select-cp" aria-labelledby="rot-cidade" data-sem-envio><option>Praia Grande</option></select>
            </div>

            <div class="grupo">
              <span class="grupo-tit" id="rot-bairros">Bairros</span>
              <details class="combo" data-combo>
                <summary aria-labelledby="rot-bairros" aria-haspopup="listbox"><span class="combo-val" data-combo-val>0 Selecionados</span><Icone nome="baixo" tamanho={16} traco={1.8} /></summary>
                <div class="combo-painel">
                  {bairros.length > 6 && (
                    <label class="combo-busca"><span class="sr-only">Buscar bairro</span><input type="search" data-combo-busca placeholder="Buscar bairro" autocomplete="off" /></label>
                  )}
                  <ul class="chk-lista" aria-label="Bairros">
                    {bairros.map((b) => (
                      <li data-nome={b.nome.toLowerCase()}>
                        <label class="chk">
                          <input type="checkbox" name="bairro" value={b.slug} checked={bairrosSel.includes(b.slug)} disabled={!!bairroFixo} />
                          <span class="chk-nome">{b.nome}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
              {bairroFixo && <input type="hidden" name="bairro" value={bairroFixo} />}
            </div>

            <div class="grupo">
              <span class="grupo-tit">Tipo de imóvel</span>
              <div class="pilulas">
                {tipos.map((t) => (
                  <label class="pilula">
                    <input type="checkbox" name="tipo" value={t.slug} checked={tiposSel.includes(t.slug)} />
                    <span>{t.nome}</span>
                  </label>
                ))}
              </div>
            </div>

            {[['quartos', 'Quartos', f.quartos], ['banheiros', 'Banheiros', f.banheiros], ['vagas', 'Vagas', f.vagas], ['suites', 'Suítes', f.suites]].map(([nome, rotulo, atual]) => (
              <div class="grupo">
                <span class="grupo-tit">{rotulo}</span>
                <div class="seg seg--num" role="radiogroup" aria-label={`${rotulo} (mínimo)`} data-seg-limpavel>
                  {[1, 2, 3, 4].map((q) => <label><input type="radio" name={nome as string} value={q} checked={atual === q} /><span>{q === 4 ? '4+' : q}</span></label>)}
                </div>
              </div>
            ))}

            <div class="grupo">
              <span class="grupo-tit">Valor</span>
              <div class="par-minmax">
                <input type="text" name="min" inputmode="numeric" placeholder="Mín." value={f.min || ''} autocomplete="off" data-moeda aria-label="Valor mínimo" />
                <input type="text" name="max" inputmode="numeric" placeholder="Máx." value={f.max || ''} autocomplete="off" data-moeda aria-label="Valor máximo" />
              </div>
            </div>

            <div class="grupo">
              <span class="grupo-tit">Área</span>
              <div class="par-minmax">
                <input type="text" name="amin" inputmode="numeric" placeholder="Mín." value={f.amin || ''} autocomplete="off" aria-label="Área mínima (m²)" />
                <input type="text" name="amax" inputmode="numeric" placeholder="Máx." value={f.amax || ''} autocomplete="off" aria-label="Área máxima (m²)" />
              </div>
            </div>

            <div class="grupo">
              <label class="grupo-tit" for="filtro-codigo">Código do imóvel</label>
              <div class="campo-lupa">
                <input id="filtro-codigo" type="search" name="q" value={f.q} maxlength="80" autocomplete="off" />
                <Icone nome="busca" tamanho={18} traco={1.6} />
              </div>
            </div>

            {GRUPOS_CARAC.map((g) => {
              const itens = CARACTERISTICAS.filter((c) => (g.ids as readonly string[]).includes(GRUPO_DA_CARAC.get(c.chave) ?? 'imovel')).filter((c) => imoveis.some(c.teste) || listaDe(f.caract).includes(c.chave));
              if (itens.length === 0) return null;
              return (
                <div class="grupo">
                  <span class="grupo-tit">{g.nome}</span>
                  <ul class="chk-lista chk-lista--fixa">
                    {itens.map((c) => (
                      <li>
                        <label class="chk">
                          <input type="checkbox" name="caract" value={c.chave} checked={listaDe(f.caract).includes(c.chave)} />
                          <span class="chk-nome">{c.rotulo}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}

            <div class="painel-pe">
              <button type="submit" class="btn btn-ouro painel-ver" data-ver><span data-ver-txt>Buscar</span></button>
            </div>
          </form>
        </section>'''
s = s[:pa] + painel + s[pb:]

# ---------- 3) coluna de resultados: topo dentro, ordenação no canto, sem status/visões/chips/mapa/sugestões
ra = s.index('        <section class="resultados" aria-labelledby="resultado-titulo">')
rb = s.index('          {resultado.total === 0 ? (')
novo_topo = '''        <section class="resultados" aria-labelledby="resultado-titulo">
          <h2 id="resultado-titulo" class="sr-only">Resultado da busca</h2>
''' + topo_interno.replace('\n  ', '\n          ').replace('  <div class="pagina-topo', '          <div class="pagina-topo', 1) + '''          <label class="ordenar ordenar--canto">
            <span class="sr-only">Ordenar por</span>
            <select name="ordem" form="form-filtros" data-ordenar aria-label="Ordenar por">
              {ORDENS.map(([v, r]) => <option value={v} selected={f.ordem === v}>{r}</option>)}
            </select>
          </label>

'''
s = s[:ra] + novo_topo + s[rb:]

# vazio simples
va = s.index('          {resultado.total === 0 ? (')
vb = s.index('          ) : (', va)
s = s[:va] + '''          {resultado.total === 0 ? (
            <div class="vazio">
              <p class="vazio-tit">Nenhum imóvel encontrado com esses filtros.</p>
              <a class="btn btn-ouro" href={caminhoBase}>Ver todos os imóveis</a>
            </div>
''' + s[vb:]

# ordenação: "Mais relevantes" no 1º lugar (rótulo igual ao da referência)
s = s.replace("['recentes', 'Mais recentes'],\n  ['relevancia', 'Relevância'],", "['recentes', 'Mais relevantes'],\n  ['relevancia', 'Relevância (mar primeiro)'],")
open(p, 'w', encoding='utf8').write(s)

# ---------- lista.ts: sem contagem ao vivo, combos, botões 1/2/3/4+ que desmarcam
p = 'scripts/lista.ts'
t = open(p, encoding='utf8').read()
t = t.replace("import { consulta, contagemAoVivo, mascaraMoeda, milhar, urlDe as urlBase } from './busca_util';", "import { consulta, mascaraMoeda, urlDe as urlBase } from './busca_util';\nimport { ligarCombos } from './combos';")
a = t.index("  const atualizarContagem = contagemAoVivo(form);")
b = t.index("  form.addEventListener('submit'")
t = t[:a] + "  ligarCombos(form);\n  // Botões redondos 1/2/3/4+: clicar de novo no marcado desmarca (a referência não tem \"Todos\").\n  form.querySelectorAll<HTMLElement>('[data-seg-limpavel]').forEach((g) => {\n    g.addEventListener('click', (ev) => {\n      const r = (ev.target as Element).closest('label')?.querySelector<HTMLInputElement>('input[type=\"radio\"]');\n      if (r && r.dataset.estava === '1') {\n        ev.preventDefault();\n        r.checked = false;\n        r.dataset.estava = '0';\n      }\n    });\n    g.addEventListener('mousedown', (ev) => {\n      g.querySelectorAll<HTMLInputElement>('input[type=\"radio\"]').forEach((r) => (r.dataset.estava = r.checked ? '1' : '0'));\n    });\n    g.addEventListener('keydown', () => g.querySelectorAll<HTMLInputElement>('input[type=\"radio\"]').forEach((r) => (r.dataset.estava = '0')));\n  });\n" + t[b:]
# remove "valores rápidos" e cmax rápido (não existem na referência)
a = t.index("  // Busca dentro da lista de bairros")
b = t.index("}\n", t.index("data-cmax-rapido")) if "data-cmax-rapido" in t else -1
print('a', a, 'b', b)
open(p, 'w', encoding='utf8').write(t)
print('ok')
