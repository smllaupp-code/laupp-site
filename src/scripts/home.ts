// Home (A4): busca do hero (bairro com seleção múltipla, contagem ao vivo, envio com URL limpa), "Buscar por código",
// abas dos destaques (Comprar | Alugar | Novos) e modal dos vídeos curtos (só existe com 3+ vídeos).
import { consulta, mascaraMoeda, urlDe } from './busca_util';
import { ligarNeon } from './neon';
import { ligarCombos } from './combos';

ligarNeon(document.querySelector<HTMLElement>('[data-neon]'));

const form = document.querySelector<HTMLFormElement>('[data-busca-home]');
if (form) {
  mascaraMoeda(form);
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    location.assign(urlDe(form, consulta(form, false)));
  });

  ligarCombos(form);

  // Celular: "Mais filtros" abre Quartos, Valor e a busca por código (o CSS só esconde com JS ativo)
  const bloco = form.closest<HTMLElement>('[data-busca-bloco]');
  const mais = form.querySelector<HTMLButtonElement>('[data-b4-mais]');
  if (bloco && mais) {
    mais.addEventListener('click', () => {
      const aberto = bloco.classList.toggle('b4-aberto');
      mais.setAttribute('aria-expanded', String(aberto));
      mais.textContent = aberto ? 'Menos filtros' : 'Mais filtros';
    });
  }
}

// ---------- abas dos destaques (acessíveis: setas movem entre abas; Embla recalcula ao ficar visível)
document.querySelectorAll<HTMLElement>('[data-abas]').forEach((raiz) => {
  const abas = [...raiz.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const paineis = [...raiz.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
  if (abas.length === 0) return;
  raiz.classList.add('abas--ativas');
  const escolher = (n: number, foco = false): void => {
    abas.forEach((a, i) => {
      a.setAttribute('aria-selected', String(i === n));
      a.tabIndex = i === n ? 0 : -1;
    });
    paineis.forEach((p, i) => {
      p.hidden = i !== n;
    });
    if (foco) abas[n].focus();
    window.dispatchEvent(new Event('resize')); // o Embla do painel que apareceu mede de novo
  };
  abas.forEach((a, i) => {
    a.addEventListener('click', () => escolher(i));
    a.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') escolher((i + 1) % abas.length, true);
      if (ev.key === 'ArrowLeft') escolher((i - 1 + abas.length) % abas.length, true);
    });
  });
  escolher(0);
});

// ---------- vídeos curtos: modal com <video> nativo (carrega só ao abrir)
const modal = document.querySelector<HTMLDialogElement>('[data-video-modal]');
if (modal) {
  const player = modal.querySelector<HTMLVideoElement>('video');
  document.querySelectorAll<HTMLButtonElement>('[data-video]').forEach((b) =>
    b.addEventListener('click', () => {
      if (!player) return;
      player.src = b.dataset.video ?? '';
      modal.showModal();
      void player.play().catch(() => undefined);
    }),
  );
  modal.addEventListener('close', () => {
    player?.pause();
    player?.removeAttribute('src');
    player?.load();
  });
  modal.addEventListener('click', (ev) => {
    if (ev.target === modal) modal.close();
  });
  modal.querySelector('[data-fechar-video]')?.addEventListener('click', () => modal.close());
}
export {};

// ---------- auditoria 09/11 (item I): esconde o WhatsApp flutuante enquanto a busca do topo está na tela
{
  const busca = document.querySelector<HTMLElement>('[data-busca-bloco]');
  if (busca && 'IntersectionObserver' in window) {
    new IntersectionObserver((itens) => {
      document.body.classList.toggle('busca-na-tela', itens.some((i) => i.isIntersecting && i.intersectionRatio > 0.25));
    }, { threshold: [0, 0.25, 0.5] }).observe(busca);
  }
}
