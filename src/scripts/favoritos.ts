// Favoritos (coração) e "Comparar até 4" guardados NO APARELHO (nanostores + @nanostores/persistent, localStorage).
// Sem conta (a conta do cliente vem depois e junta estes códigos). Só códigos de imóvel: nenhum dado pessoal.
// As páginas /favoritos e /comparar são montadas NO SERVIDOR a partir de ?c=1058,1066 (dados da listagem do ImobDeal).
import { persistentAtom } from '@nanostores/persistent';

const MAX_COMPARAR = 4;
const codificar = { encode: JSON.stringify, decode: (v: string): number[] => {
  try {
    const a = JSON.parse(v);
    return Array.isArray(a) ? a.filter((n) => Number.isInteger(n) && n > 0).slice(0, 60) : [];
  } catch {
    return [];
  }
} };
export const $favoritos = persistentAtom<number[]>('laupp-favoritos', [], codificar);
export const $comparar = persistentAtom<number[]>('laupp-comparar', [], codificar);

function alternar(lista: number[], codigo: number, max = Infinity): number[] {
  if (lista.includes(codigo)) return lista.filter((c) => c !== codigo);
  return lista.length >= max ? lista : [...lista, codigo];
}

function pintar(): void {
  const fav = $favoritos.get();
  const cmp = $comparar.get();
  document.querySelectorAll<HTMLButtonElement>('[data-fav]').forEach((b) => {
    const on = fav.includes(Number(b.dataset.fav));
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Tirar dos favoritos' : 'Salvar nos favoritos');
  });
  document.querySelectorAll<HTMLButtonElement>('[data-cmp]').forEach((b) => {
    const on = cmp.includes(Number(b.dataset.cmp));
    b.setAttribute('aria-pressed', String(on));
    b.disabled = !on && cmp.length >= MAX_COMPARAR;
    b.setAttribute('aria-label', on ? 'Tirar da comparação' : 'Comparar este imóvel');
  });
  document.documentElement.classList.toggle('tem-cmp', cmp.length > 0);
  // Contador de favoritos no cabeçalho e na gaveta (A2).
  document.querySelectorAll<HTMLElement>('[data-fav-count]').forEach((n) => {
    n.textContent = String(fav.length);
    n.hidden = fav.length === 0;
  });
  document.querySelectorAll<HTMLAnchorElement>('[data-link-favoritos]').forEach((a) => {
    a.href = fav.length ? `/favoritos?c=${fav.join(',')}` : '/favoritos';
  });
  const barra = document.querySelector<HTMLElement>('[data-barra-cmp]');
  if (barra) {
    barra.hidden = fav.length === 0 && cmp.length === 0;
    const lf = barra.querySelector<HTMLAnchorElement>('[data-link-fav]');
    const lc = barra.querySelector<HTMLAnchorElement>('[data-link-cmp]');
    if (lf) {
      lf.href = `/favoritos?c=${fav.join(',')}`;
      lf.textContent = `Favoritos (${fav.length})`;
      lf.hidden = fav.length === 0;
    }
    if (lc) {
      lc.href = `/comparar?c=${cmp.join(',')}`;
      lc.textContent = `Comparar (${cmp.length}/${MAX_COMPARAR})`;
      lc.hidden = cmp.length < 2;
    }
  }
  // Páginas /favoritos e /comparar sem ?c= (aberta pelo menu): leva para a lista guardada no aparelho.
  const destino = document.querySelector<HTMLElement>('[data-sem-lista]')?.dataset.semLista;
  if (destino === 'fav' && fav.length) location.replace(`/favoritos?c=${fav.join(',')}`);
  if (destino === 'cmp' && cmp.length) location.replace(`/comparar?c=${cmp.join(',')}`);
}

let timerToast: number | undefined;
/** Aviso curto (ex.: "Salvo nos favoritos — Ver"). O elemento é uma região viva no rodapé de Base.astro. */
function avisar(texto: string, link?: { href: string; rotulo: string }): void {
  const t = document.querySelector<HTMLElement>('[data-toast]');
  if (!t) return;
  t.textContent = '';
  const span = document.createElement('span');
  span.textContent = texto;
  t.append(span);
  if (link) {
    const a = document.createElement('a');
    a.href = link.href;
    a.textContent = link.rotulo;
    t.append(' ', a);
  }
  t.classList.add('toast--on');
  window.clearTimeout(timerToast);
  timerToast = window.setTimeout(() => t.classList.remove('toast--on'), 4000);
}

document.addEventListener('click', (ev) => {
  const alvo = ev.target as Element | null;
  const f = alvo?.closest?.('[data-fav]') as HTMLElement | null;
  if (f) {
    ev.preventDefault();
    const antes = $favoritos.get();
    const codigo = Number(f.dataset.fav);
    $favoritos.set(alternar(antes, codigo));
    const salvou = !antes.includes(codigo);
    f.classList.remove('pop');
    if (salvou) {
      void f.offsetWidth;
      f.classList.add('pop');
    }
    avisar(salvou ? 'Salvo nos favoritos.' : 'Tirado dos favoritos.', salvou ? { href: `/favoritos?c=${$favoritos.get().join(',')}`, rotulo: 'Ver' } : undefined);
  }
  const c = alvo?.closest?.('[data-cmp]') as HTMLElement | null;
  if (c) {
    ev.preventDefault();
    const antes = $comparar.get();
    const codigo = Number(c.dataset.cmp);
    $comparar.set(alternar(antes, codigo, MAX_COMPARAR));
    const entrou = !antes.includes(codigo) && $comparar.get().includes(codigo);
    if (entrou) avisar('Adicionado à comparação.', $comparar.get().length >= 2 ? { href: `/comparar?c=${$comparar.get().join(',')}`, rotulo: 'Comparar' } : undefined);
  }
  const limpar = alvo?.closest?.('[data-limpar-cmp]');
  if (limpar) $comparar.set([]);
});
$favoritos.listen(pintar);
$comparar.listen(pintar);
pintar();
