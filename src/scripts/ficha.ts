// Ficha do imóvel (A6): menu de compartilhar, imprimir, "ler mais", barra de âncoras com seção ativa, barra fixa do
// celular (aparece depois de 1 tela), e o modo "Agendar visita" (próximos 7 dias + manhã/tarde) que monta a mensagem
// do lead. Nada aqui chama a API do ImobDeal; o envio continua em /api/lead (public/js/site.js).
const raiz = document.documentElement;

// ---------- compartilhar: WhatsApp (link no HTML), copiar link e compartilhamento nativo quando existir
const comp = document.querySelector<HTMLElement>('[data-compart]');
if (comp) {
  const botao = comp.querySelector<HTMLButtonElement>('[data-compart-abrir]');
  const menu = comp.querySelector<HTMLElement>('[data-compart-menu]');
  const nativo = comp.querySelector<HTMLButtonElement>('[data-share-nativo]');
  if (botao && menu) {
    const url = menu.dataset.url ?? location.href;
    const texto = menu.dataset.texto ?? document.title;
    const fechar = (foco = false): void => {
      menu.hidden = true;
      botao.setAttribute('aria-expanded', 'false');
      if (foco) botao.focus();
    };
    botao.addEventListener('click', () => {
      menu.hidden = !menu.hidden;
      botao.setAttribute('aria-expanded', String(!menu.hidden));
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !menu.hidden) fechar(true);
    });
    document.addEventListener('click', (ev) => {
      if (!menu.hidden && !comp.contains(ev.target as Node)) fechar();
    });
    menu.querySelector('[data-copiar-link]')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        const t = document.querySelector<HTMLElement>('[data-toast]');
        if (t) {
          t.textContent = 'Link copiado.';
          t.classList.add('toast--on');
          window.setTimeout(() => t.classList.remove('toast--on'), 2500);
        }
      } catch {
        window.prompt('Copie o link:', url);
      }
      fechar(true);
    });
    if (nativo && typeof navigator.share === 'function') {
      nativo.hidden = false;
      nativo.addEventListener('click', () => {
        void navigator.share({ title: texto, url }).catch(() => undefined);
        fechar(true);
      });
    }
  }
}

document.querySelectorAll('[data-imprimir]').forEach((b) => b.addEventListener('click', () => window.print()));

// ---------- descrição: "Ler mais" a partir de 7 linhas (aria-expanded)
document.querySelectorAll<HTMLElement>('[data-desc]').forEach((bloco) => {
  const botao = bloco.parentElement?.querySelector<HTMLButtonElement>('[data-ler-mais]');
  if (!botao) return;
  const excede = bloco.scrollHeight > bloco.clientHeight + 4;
  if (!excede) {
    bloco.classList.remove('desc--corte');
    botao.hidden = true;
    return;
  }
  botao.hidden = false;
  botao.addEventListener('click', () => {
    const aberto = bloco.classList.toggle('desc--corte') === false;
    botao.setAttribute('aria-expanded', String(aberto));
    botao.textContent = aberto ? 'Ler menos' : 'Ler mais';
  });
});

// ---------- barra de âncoras: destaca a seção visível
const ancoras = document.querySelector<HTMLElement>('[data-ancoras]');
if (ancoras && 'IntersectionObserver' in window) {
  const links = [...ancoras.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  const alvos = links.map((a) => document.getElementById(a.getAttribute('href')!.slice(1))).filter((e): e is HTMLElement => !!e);
  const visiveis = new Set<string>();
  const marcar = (): void => {
    const primeiro = alvos.find((s) => visiveis.has(s.id));
    links.forEach((a) => {
      const on = !!primeiro && a.getAttribute('href') === `#${primeiro.id}`;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  const obs = new IntersectionObserver(
    (es) => {
      es.forEach((e) => (e.isIntersecting ? visiveis.add(e.target.id) : visiveis.delete(e.target.id)));
      marcar();
    },
    { rootMargin: '-120px 0px -55% 0px' },
  );
  alvos.forEach((s) => obs.observe(s));
}

// ---------- barra fixa do celular: depois de rolar 1 tela
const barra = document.querySelector<HTMLElement>('[data-barra-fixa]');
if (barra) {
  const atualizar = (): void => barra.classList.toggle('visivel', window.scrollY > window.innerHeight * 0.9);
  window.addEventListener('scroll', atualizar, { passive: true });
  atualizar();
}

// ---------- Agendar visita × Tenho interesse
const caixa = document.querySelector<HTMLElement>('[data-contato]');
if (caixa) {
  const form = caixa.querySelector<HTMLFormElement>('form[data-lead]');
  const visita = caixa.querySelector<HTMLElement>('[data-visita]');
  const dias = caixa.querySelector<HTMLElement>('[data-visita-dias]');
  const msg = form?.elements.namedItem('mensagem') as HTMLTextAreaElement | null;
  const ctx = form?.elements.namedItem('contexto') as HTMLInputElement | null;
  const enviar = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
  const modos = [...caixa.querySelectorAll<HTMLButtonElement>('[data-modo]')];
  const codigo = (form?.elements.namedItem('codigo') as HTMLInputElement | null)?.value ?? '';
  const original = msg?.value ?? '';
  let modo: 'visita' | 'interesse' = 'visita';

  if (dias && visita) {
    const fmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
    const curto = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
    for (let n = 1; n <= 7; n++) {
      const d = new Date();
      d.setDate(d.getDate() + n);
      const rot = document.createElement('label');
      rot.className = 'visita-op';
      const inp = document.createElement('input');
      inp.type = 'radio';
      inp.name = 'visita_dia';
      inp.value = fmt.format(d);
      if (n === 1) inp.checked = true;
      const sp = document.createElement('span');
      sp.textContent = curto.format(d).replace('.', '');
      rot.append(inp, sp);
      dias.append(rot);
    }
  }

  const montarTexto = (): void => {
    if (!msg) return;
    if (modo !== 'visita') {
      msg.value = original;
      return;
    }
    const dia = (caixa.querySelector<HTMLInputElement>('input[name="visita_dia"]:checked') ?? { value: 'o mais breve possível' }).value;
    const periodo = (caixa.querySelector<HTMLInputElement>('input[name="visita_periodo"]:checked') ?? { value: 'manhã' }).value;
    msg.value = `Olá, tenho interesse no imóvel de código ${codigo}. Gostaria de agendar uma visita: ${dia}, de ${periodo}.`;
  };

  const definirModo = (m: 'visita' | 'interesse'): void => {
    modo = m;
    modos.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
    if (visita) visita.hidden = m !== 'visita';
    if (ctx) ctx.value = m === 'visita' ? 'imovel:visita' : 'imovel';
    if (enviar) enviar.textContent = m === 'visita' ? 'Agendar visita' : 'Tenho interesse';
    montarTexto();
  };
  modos.forEach((b) => b.addEventListener('click', () => definirModo(b.dataset.modo as 'visita' | 'interesse')));
  caixa.addEventListener('change', (ev) => {
    if ((ev.target as HTMLInputElement).name?.startsWith('visita_')) montarTexto();
  });
  // Links "Agendar visita" da barra fixa e do topo escolhem o modo antes de rolar até o formulário
  document.querySelectorAll<HTMLElement>('[data-abrir-visita]').forEach((a) =>
    a.addEventListener('click', () => {
      definirModo('visita');
      raiz.classList.add('contato-foco');
    }),
  );
  if (visita) definirModo('visita');
}
export {};

// Vistos recentemente (só neste aparelho; a área do cliente lê daqui). Guarda código e título, no máximo 20.
try {
  const art = document.querySelector<HTMLElement>('[data-codigo-imovel]');
  const codigo = Number(art?.dataset.codigoImovel);
  if (codigo) {
    const titulo = document.querySelector('#imovel-titulo')?.textContent?.trim() ?? '';
    const lista = (JSON.parse(localStorage.getItem('laupp-vistos') ?? '[]') as { codigo: number; titulo?: string }[]).filter((v) => v.codigo !== codigo);
    localStorage.setItem('laupp-vistos', JSON.stringify([{ codigo, titulo }, ...lista].slice(0, 20)));
  }
} catch {
  /* sem armazenamento local */
}
