// 14/11/2026 (auditoria A4): no celular os filtros de /lancamentos ficam recolhidos atrás do botão "Filtrar lançamentos",
// com a contagem de filtros ativos. Sem JS (sem a classe html.js) tudo continua aberto. Só mexe na apresentação; a lógica dos filtros é do lanc_lista.ts.
const painel = document.querySelector<HTMLElement>('.lc-painel-filtros');
const botao = painel?.querySelector<HTMLButtonElement>('[data-lc-recolhe-btn]') ?? null;
const contador = painel?.querySelector<HTMLElement>('[data-lc-n]') ?? null;
if (painel && botao && contador) {
  const form = painel.querySelector<HTMLFormElement>('#lc-filtros');
  const alternar = (abrir: boolean): void => {
    painel.classList.toggle('lc-aberto', abrir);
    botao.setAttribute('aria-expanded', String(abrir));
  };
  botao.addEventListener('click', () => alternar(!painel.classList.contains('lc-aberto')));
  const contar = (): void => {
    let n = 0;
    form?.querySelectorAll<HTMLSelectElement>('select').forEach((s) => { if (s.value) n++; });
    form?.querySelectorAll<HTMLElement>('[data-faixa]').forEach((f) => {
      const [min, max] = Array.from(f.querySelectorAll<HTMLInputElement>('input[type=range]'));
      if (min && max && (min.value !== min.min || max.value !== max.max)) n++;
    });
    if (painel.querySelector<HTMLInputElement>('#lc-so-cabe')?.checked) n++;
    contador.textContent = String(n);
    contador.hidden = n === 0;
    botao.setAttribute('aria-label', n ? `Filtrar lançamentos, ${n} ${n === 1 ? 'filtro ativo' : 'filtros ativos'}` : 'Filtrar lançamentos');
  };
  painel.addEventListener('input', contar);
  painel.addEventListener('change', contar);
  painel.addEventListener('click', () => window.setTimeout(contar, 0));
  contar();
}
