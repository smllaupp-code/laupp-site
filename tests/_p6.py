import os, re
os.chdir(r'D:\ProjetosClaude\Sistemas\site_laupp\app\src')

# ---- combos.ts compartilhado (home e lista)
open('scripts/combos.ts', 'w', encoding='utf8').write('''// Selects de seleção múltipla (Tipo, Bairros) no padrão da referência: "0 Selecionados" / "2 Selecionados", busca dentro da lista,
// Esc e clique fora fecham. Usado na busca da home e no painel da lista.
export function ligarCombos(raiz: ParentNode): void {
  const combos = [...raiz.querySelectorAll<HTMLDetailsElement>('[data-combo]')];
  const resumo = (combo: HTMLDetailsElement): void => {
    const val = combo.querySelector<HTMLElement>('[data-combo-val]');
    if (!val) return;
    const n = combo.querySelectorAll('input[type="checkbox"]:checked').length;
    val.textContent = n === 0 ? '0 Selecionados' : `${n} Selecionados`;
    val.classList.toggle('combo-val--ativo', n > 0);
  };
  combos.forEach((combo) => {
    resumo(combo);
    combo.addEventListener('change', () => resumo(combo));
    combo.addEventListener('toggle', () => {
      if (combo.open) {
        combos.filter((o) => o !== combo).forEach((o) => (o.open = false));
        combo.querySelector<HTMLInputElement>('[data-combo-busca]')?.focus();
      }
    });
    const busca = combo.querySelector<HTMLInputElement>('[data-combo-busca]');
    busca?.addEventListener('input', () => {
      const t = busca.value.trim().toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
      combo.querySelectorAll<HTMLElement>('.chk-lista > li').forEach((li) => {
        const nome = (li.dataset.nome ?? '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
        li.hidden = !!t && !nome.includes(t);
      });
    });
  });
  document.addEventListener('click', (ev) => {
    combos.forEach((c) => {
      if (c.open && !c.contains(ev.target as Node)) c.open = false;
    });
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    combos.forEach((c) => {
      if (c.open) {
        c.open = false;
        c.querySelector('summary')?.focus();
      }
    });
  });
}
''')

s = open('scripts/home.ts', encoding='utf8').read()
a = s.index('  // Combos de seleção múltipla')
b = s.index('// ---------- abas dos destaques')
# o bloco termina no "}" que fecha o if (form), logo antes de b
fim = s.rindex('}', a, b)
s = s[:a] + '  ligarCombos(form);\n' + s[fim:]
s = s.replace("import { ligarNeon } from './neon';", "import { ligarNeon } from './neon';\nimport { ligarCombos } from './combos';")
open('scripts/home.ts', 'w', encoding='utf8').write(s)

# ---- BuscaHero: textos "0 Selecionados"
p = 'components/BuscaHero.astro'
s = open(p, encoding='utf8').read()
s = s.replace('data-padrao="Todos"', 'data-padrao="0 Selecionados"').replace('data-padrao="Todos os bairros"', 'data-padrao="0 Selecionados"')
s = s.replace('<span class="combo-val" data-combo-val>Todos</span>', '<span class="combo-val" data-combo-val>0 Selecionados</span>').replace('<span class="combo-val" data-combo-val>Todos os bairros</span>', '<span class="combo-val" data-combo-val>0 Selecionados</span>')
open(p, 'w', encoding='utf8').write(s)
print('ok')
