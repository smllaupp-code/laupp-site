// Selects de seleção múltipla (Tipo, Bairros) no padrão da referência: "0 Selecionados" / "2 Selecionados", busca dentro da lista,
// Esc e clique fora fecham. Usado na busca da home e no painel da lista.
export function ligarCombos(raiz: ParentNode): void {
  const combos = [...raiz.querySelectorAll<HTMLDetailsElement>('[data-combo]')];
  const resumo = (combo: HTMLDetailsElement): void => {
    const val = combo.querySelector<HTMLElement>('[data-combo-val]');
    if (!val) return;
    const n = combo.querySelectorAll('input[type="checkbox"]:checked').length;
    const padrao = combo.dataset.padrao;
    if (n === 0 && padrao && !/^0 /.test(padrao)) {
      // Nada marcado: mostra o rótulo explicativo (ex.: "Todos os tipos") em vez de "0 Selecionados".
      val.textContent = padrao;
    } else {
      const b = document.createElement('b');
      b.textContent = String(n);
      val.replaceChildren(b, ' Selecionados');
    }
    val.classList.toggle('combo-val--ativo', n > 0);
  };
  combos.forEach((combo) => {
    resumo(combo);
    combo.addEventListener('change', () => resumo(combo));
    combo.addEventListener('toggle', () => {
      if (combo.open) {
        combos.filter((o) => o !== combo).forEach((o) => (o.open = false));
        // Só no computador (mouse): no celular o foco abriria o teclado por cima da lista, como a referência evita.
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
          combo.querySelector<HTMLInputElement>('[data-combo-busca]')?.focus();
        }
      }
    });
    const busca = combo.querySelector<HTMLInputElement>('[data-combo-busca]');
    busca?.addEventListener('input', () => {
      const t = busca.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      combo.querySelectorAll<HTMLElement>('.chk-lista > li').forEach((li) => {
        const nome = (li.dataset.nome ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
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
