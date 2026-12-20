// 14/11/2026 (auditoria A5): no celular a lista (/bairro/*, /imoveis) mostra 8 cartões e um botão "Ver mais imóveis" que libera
// mais 6 por vez. Os 20 cartões da página continuam no HTML (links rastreáveis, SEO igual); os escondidos com display:none não baixam foto.
// A paginação numerada e o "rel=next" seguem abaixo. Só no celular/tablet (<= 899 px); no computador nada muda.
const INICIAL = 8;
const PASSO = 6;
const grade = document.querySelector<HTMLElement>('[data-resultados]');
if (grade) {
  const mq = window.matchMedia('(max-width: 899px)');
  let visiveis = INICIAL;
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'btn btn-borda ver-mais-cards';
  const wrap = document.createElement('p');
  wrap.className = 'ver-mais-wrap';
  wrap.append(botao);
  grade.after(wrap);
  const cartoes = (): HTMLElement[] => Array.from(grade.querySelectorAll<HTMLElement>(':scope > article.card'));
  const aplicar = (): void => {
    const todos = cartoes();
    const ativo = mq.matches && todos.length > INICIAL;
    todos.forEach((c, n) => c.classList.toggle('card--recolhido', ativo && n >= visiveis));
    const restam = ativo ? Math.max(0, todos.length - visiveis) : 0;
    wrap.hidden = restam === 0;
    botao.textContent = `Ver mais imóveis (${restam} nesta página)`;
  };
  botao.addEventListener('click', () => {
    const antes = visiveis;
    visiveis += PASSO;
    aplicar();
    cartoes()[antes]?.querySelector<HTMLAnchorElement>('h2 a, h3 a')?.focus({ preventScroll: false });
  });
  new MutationObserver(() => aplicar()).observe(grade, { childList: true });
  mq.addEventListener('change', aplicar);
  aplicar();
}
export {};
