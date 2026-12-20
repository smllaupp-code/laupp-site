// Interface global da Onda A: cabeçalho fixo (A2), mega-menu de bairros, gaveta do celular, WhatsApp flutuante e a
// altura do aviso de cookies (A1) escrita em --altura-cookie para os elementos fixos subirem. Sem dependências.
const raiz = document.documentElement;

// ---------- cabeçalho: sólido depois de 8 px de rolagem (linha + fundo), altura exposta em --topo-h
const topo = document.querySelector<HTMLElement>('[data-topo]');
if (topo) {
  let agendado = false;
  const atualizar = (): void => {
    agendado = false;
    topo.classList.toggle('topo--solido', window.scrollY > 8);
    raiz.style.setProperty('--topo-h', `${topo.offsetHeight}px`);
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!agendado) {
        agendado = true;
        requestAnimationFrame(atualizar);
      }
    },
    { passive: true },
  );
  window.addEventListener('resize', atualizar, { passive: true });
  requestAnimationFrame(atualizar);
}

// ---------- mega-menu "Bairros" (botão abre/fecha; Esc e clique fora fecham; foco volta ao botão)
document.querySelectorAll<HTMLElement>('[data-mega]').forEach((mega) => {
  const botao = mega.querySelector<HTMLButtonElement>('.mega-btn');
  const painel = mega.querySelector<HTMLElement>('.mega');
  if (!botao || !painel) return;
  const fechar = (devolverFoco = false): void => {
    painel.hidden = true;
    botao.setAttribute('aria-expanded', 'false');
    if (devolverFoco) botao.focus();
  };
  botao.addEventListener('click', () => {
    const abrir = painel.hidden;
    painel.hidden = !abrir;
    botao.setAttribute('aria-expanded', String(abrir));
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !painel.hidden) fechar(true);
  });
  document.addEventListener('click', (ev) => {
    if (!painel.hidden && !mega.contains(ev.target as Node)) fechar();
  });
  mega.addEventListener('focusout', (ev) => {
    const para = (ev as FocusEvent).relatedTarget as Node | null;
    if (para && !mega.contains(para)) fechar();
  });
});

// ---------- gaveta do celular (<dialog> modal): abre pelo hambúrguer; fecha com Esc, X, clique fora ou ao escolher um link
const gaveta = document.querySelector<HTMLDialogElement>('[data-gaveta]');
if (gaveta && typeof gaveta.showModal === 'function') {
  let origem: HTMLElement | null = null;
  document.querySelectorAll<HTMLElement>('[data-abrir-gaveta]').forEach((b) =>
    b.addEventListener('click', () => {
      origem = b;
      gaveta.showModal();
      raiz.classList.add('sem-rolagem');
    }),
  );
  gaveta.querySelector('[data-fechar-gaveta]')?.addEventListener('click', () => gaveta.close());
  gaveta.addEventListener('click', (ev) => {
    if (ev.target === gaveta) gaveta.close(); // clique no fundo (fora do painel)
    else if ((ev.target as Element).closest('a')) gaveta.close();
  });
  gaveta.addEventListener('close', () => {
    raiz.classList.remove('sem-rolagem');
    origem?.focus();
  });
  // Se a janela passar a ser larga (computador), a gaveta não faz sentido aberta.
  window.matchMedia('(min-width: 1025px)').addEventListener('change', (e) => {
    if (e.matches && gaveta.open) gaveta.close();
  });
}

// ---------- WhatsApp flutuante: dica "Falar no WhatsApp" 1 vez por sessão, aparece após 10 s e some em 6 s
const dica = document.querySelector<HTMLElement>('[data-zap-dica]');
if (dica) {
  let jaVista = false;
  try {
    jaVista = sessionStorage.getItem('laupp-zap-dica') === '1';
  } catch {
    /* sem armazenamento: mostra mesmo assim */
  }
  if (!jaVista) {
    window.setTimeout(() => {
      dica.hidden = false;
      try {
        sessionStorage.setItem('laupp-zap-dica', '1');
      } catch {
        /* ok */
      }
      window.setTimeout(() => {
        dica.hidden = true;
      }, 6000);
    }, 10000);
  }
}

// ---------- altura do aviso de cookies → --altura-cookie (os fixos "sobem" enquanto o aviso existir)
function observarCookie(): void {
  let ro: ResizeObserver | undefined; let barraObs: Element | null = null; let cmObs: Element | null = null;
  const medir = (): void => {
    const cm = document.querySelector<HTMLElement>('#cc-main .cm');
    const visivel = raiz.classList.contains('show--consent') && !!cm;
    // Quanto do rodapé da janela o aviso ocupa (altura + margem): os elementos fixos sobem exatamente isso.
    raiz.style.setProperty('--altura-cookie', visivel && cm ? `${Math.max(cm.offsetHeight, Math.round(window.innerHeight - cm.getBoundingClientRect().top))}px` : '0px'); const barra = document.querySelector<HTMLElement>('[data-barra-lista], [data-barra-fixa]'); const barraVisivel = !!barra && getComputedStyle(barra).display !== 'none' && barra.offsetHeight > 0; raiz.style.setProperty('--altura-barra', barraVisivel && barra ? `${barra.offsetHeight}px` : '0px'); if (barra && barra !== barraObs) { if (!ro) ro = new ResizeObserver(medir); ro.observe(barra); barraObs = barra; }
    if (visivel && cm && cm !== cmObs) { if (!ro) ro = new ResizeObserver(medir); cmObs = cm;
      // ro já garantido acima
      ro.observe(cm);
      // O aviso entra com animação (transform): mede de novo quando ela termina.
      cm.addEventListener('transitionend', medir);
      window.setTimeout(medir, 700);
      window.setTimeout(medir, 1500);
    }
    if (!visivel) cmObs = null;
    if (!visivel && !barra && ro) {
      barraObs = null;
      ro.disconnect();
      ro = undefined;
    }
  };
  new MutationObserver(medir).observe(raiz, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', medir, { passive: true });
  medir();
}
observarCookie();
export {};

// ---------- ficha: aba ativa (sublinhado) conforme a rolagem
{
  const nav = document.querySelector<HTMLElement>('.ficha-abas');
  if (nav) {
    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a')).slice(0, 3);
    const alvo = (a: HTMLAnchorElement): Element | null => {
      const e = document.getElementById((a.getAttribute('href') ?? '').slice(1));
      return e ? (e.closest('section') ?? e) : null;
    };
    const marcar = (): void => {
      let ativo = links[0];
      for (const a of links) { const t = alvo(a); if (t && t.getBoundingClientRect().top <= 140) ativo = a; }
      for (const a of links) { if (a === ativo) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    };
    marcar();
    window.addEventListener('scroll', marcar, { passive: true });
  }
}
