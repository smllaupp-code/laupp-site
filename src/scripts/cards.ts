// Carrossel de fotos dentro do cartão (v5): rolagem nativa com snap + setas (PC) + contador. Sem biblioteca.
// Delegação de eventos: funciona também em cartões que entram depois (Carregar mais).
const atualizar = (foto: HTMLElement): void => {
  const trilho = foto.querySelector<HTMLElement>('[data-card-trilho]');
  if (!trilho) return;
  const n = trilho.children.length;
  const i = Math.min(n - 1, Math.max(0, Math.round(trilho.scrollLeft / Math.max(1, trilho.clientWidth))));
  const conta = foto.querySelector<HTMLElement>('[data-card-conta]');
  const total = Number(conta?.dataset.total) || n;
  if (conta) conta.textContent = `${i + 1}/${total}`;
  foto.querySelector<HTMLElement>('[data-card-seta="-1"]')?.toggleAttribute('hidden', i === 0);
  foto.querySelector<HTMLElement>('[data-card-seta="1"]')?.toggleAttribute('hidden', i === n - 1);
  foto.querySelector<HTMLElement>('[data-card-mais]')?.toggleAttribute('hidden', i !== n - 1);
};

// Clicar na foto abre o imovel (a foto fica acima do link esticado do cartao para o dedo poder rolar o carrossel).
document.addEventListener('click', (ev) => {
  const alvo = ev.target as Element;
  if (alvo.closest('[data-card-seta], .card-acoes, a, button')) return;
  const foto = alvo.closest<HTMLElement>('[data-card-foto]');
  const link = foto?.closest('.card')?.querySelector<HTMLAnchorElement>('h2 a, h3 a');
  if (foto && link) {
    const e = ev as MouseEvent;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) window.open(link.href, '_blank');
    else location.assign(link.href);
  }
});

document.addEventListener('click', (ev) => {
  const b = (ev.target as Element).closest<HTMLElement>('[data-card-seta]');
  if (!b) return;
  ev.preventDefault();
  ev.stopPropagation();
  const foto = b.closest<HTMLElement>('[data-card-foto]');
  const trilho = foto?.querySelector<HTMLElement>('[data-card-trilho]');
  if (!trilho) return;
  const dir = Number(b.dataset.cardSeta);
  trilho.scrollBy({ left: dir * trilho.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

document.addEventListener(
  'scroll',
  (ev) => {
    const t = ev.target;
    if (!(t instanceof HTMLElement) || !t.matches('[data-card-trilho]')) return;
    const foto = t.closest<HTMLElement>('[data-card-foto]');
    if (foto) atualizar(foto);
  },
  true,
);
