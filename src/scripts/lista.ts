// Lista de imóveis (A5): contagem ao vivo no botão "Ver N imóveis", envio com URL limpa (vírgulas), busca de bairro,
// valores rápidos, modos Grade | Lista | Mapa (pins por BAIRRO), painel em tela cheia no celular, folha "Ordenar" e
// "Carregar mais" (busca a próxima página já renderizada no servidor; sem chamada nova ao ImobDeal).
import { consulta, mascaraMoeda, urlDe as urlBase } from './busca_util';
import { ligarCombos } from './combos';

const raiz = document.documentElement;
const lista = document.querySelector<HTMLElement>('[data-lista]');
const form = document.querySelector<HTMLFormElement>('[data-form-filtros]');

const urlDe = (sp: URLSearchParams): string => (form ? urlBase(form, sp) : '/imoveis');

if (form) mascaraMoeda(form);

// ---------- contagem ao vivo (debounce 250 ms) e envio com URL limpa
if (form) {
  ligarCombos(form);
  // Botões redondos 1/2/3/4+: clicar de novo no marcado desmarca (a referência não tem "Todos").
  form.querySelectorAll<HTMLElement>('[data-seg-limpavel]').forEach((g) => {
    g.addEventListener('click', (ev) => {
      const r = (ev.target as Element).closest('label')?.querySelector<HTMLInputElement>('input[type="radio"]');
      if (r && r.dataset.estava === '1') {
        ev.preventDefault();
        r.checked = false;
        r.dataset.estava = '0';
      }
    });
    g.addEventListener('mousedown', (ev) => {
      g.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((r) => (r.dataset.estava = r.checked ? '1' : '0'));
    });
    g.addEventListener('keydown', () => g.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((r) => (r.dataset.estava = '0')));
  });
  // Botão único COMPRAR/ALUGAR (como na referência): clicar troca de um para o outro.
  form.querySelector<HTMLElement>('.seg--negocio')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    const rs = [...form.querySelectorAll<HTMLInputElement>('.seg--negocio input')];
    const atual = rs.findIndex((r) => r.checked);
    rs[(atual + 1) % rs.length].checked = true;
  });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    location.assign(urlDe(consulta(form)));
  });

  // 09/11 noite (Samuel, "igual Casa Paris, dinâmico"): no COMPUTADOR cada filtro marcado já aplica sozinho — a lista, o
  // título e o endereço mudam na hora, sem apertar "Buscar". Troca suave (View Transitions entre páginas, CSS) e a tela
  // volta para a mesma altura. Campos de digitar (valor, área, código) aplicam ao sair do campo ou com Enter.
  // No celular continua o painel com "Ver resultados" (aplicar a cada toque fecharia o painel).
  const noComputador = (): boolean => window.matchMedia('(min-width: 900px)').matches;
  let tempo = 0;
  const aplicarJa = (atraso: number): void => {
    if (!noComputador()) return;
    window.clearTimeout(tempo);
    tempo = window.setTimeout(() => {
      const destino = urlDe(consulta(form));
      if (destino === location.pathname + location.search) return;
      try { sessionStorage.setItem('laupp_rolagem', JSON.stringify({ p: location.pathname, y: window.scrollY, f: form.closest('.painel')?.scrollTop ?? 0 })); } catch { /* sem storage: só não guarda a altura */ }
      location.assign(destino);
    }, atraso);
  };
  form.addEventListener('change', (ev) => {
    const alvo = ev.target as HTMLInputElement | null;
    if (!alvo || alvo.matches('[data-sem-envio], [data-combo-busca]')) return;
    // caixinhas de bairro/tipo: espera um pouco para a pessoa marcar mais de uma
    aplicarJa(alvo.type === 'checkbox' ? 700 : 150);
  });
  // volta para a mesma altura depois da troca
  try {
    const r = JSON.parse(sessionStorage.getItem('laupp_rolagem') ?? 'null') as { p: string; y: number; f: number } | null;
    sessionStorage.removeItem('laupp_rolagem');
    if (r && r.p === location.pathname && noComputador()) {
      window.scrollTo(0, r.y);
      const pn = form.closest<HTMLElement>('.painel');
      if (pn) pn.scrollTop = r.f;
    }
  } catch { /* ok */ }

  // Ordenação fora do formulário (select associado por form="form-filtros")
  document.querySelector<HTMLSelectElement>('[data-ordenar]')?.addEventListener('change', () => {
    location.assign(urlDe(consulta(form)));
  });
}

// ---------- painel de filtros em tela cheia no celular (foco preso, Esc fecha, rolagem do fundo travada)
const painel = document.querySelector<HTMLElement>('[data-painel]');
if (lista && painel) {
  let origem: HTMLElement | null = null;
  const focaveis = (): HTMLElement[] => [...painel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, summary')].filter((e) => e.offsetParent !== null);
  const fechar = (): void => {
    lista.classList.remove('painel--aberto');
    raiz.classList.remove('sem-rolagem');
    painel.removeAttribute('role');
    painel.removeAttribute('aria-modal');
    origem?.focus();
  };
  const abrir = (b: HTMLElement): void => {
    origem = b;
    lista.classList.add('painel--aberto');
    raiz.classList.add('sem-rolagem');
    painel.setAttribute('role', 'dialog');
    painel.setAttribute('aria-modal', 'true');
    focaveis()[0]?.focus();
  };
  document.querySelectorAll<HTMLElement>('[data-abrir-painel]').forEach((b) => b.addEventListener('click', () => abrir(b)));
  painel.querySelector('[data-fechar-painel]')?.addEventListener('click', fechar);
  document.addEventListener('keydown', (ev) => {
    if (!lista.classList.contains('painel--aberto')) return;
    if (ev.key === 'Escape') fechar();
    if (ev.key === 'Tab') {
      const f = focaveis();
      if (!f.length) return;
      const primeiro = f[0];
      const ultimo = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === primeiro) {
        ev.preventDefault();
        ultimo.focus();
      } else if (!ev.shiftKey && document.activeElement === ultimo) {
        ev.preventDefault();
        primeiro.focus();
      }
    }
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => {
    if (e.matches) fechar();
  });
  // "Mais filtros" da home leva para cá com #filtros: no celular abre o painel direto.
  const primeiro = document.querySelector<HTMLElement>('[data-abrir-painel]');
  if (location.hash === '#filtros' && primeiro && window.matchMedia('(max-width: 899px)').matches) abrir(primeiro);
}

// ---------- folha "Ordenar" (celular)
const folha = document.querySelector<HTMLDialogElement>('[data-folha-ordenar]');
if (folha && form) {
  document.querySelector('[data-abrir-ordenar]')?.addEventListener('click', () => folha.showModal());
  folha.addEventListener('click', (ev) => {
    if (ev.target === folha) folha.close();
  });
  folha.addEventListener('close', () => {
    const v = folha.returnValue;
    if (!v) return;
    const sel = document.querySelector<HTMLSelectElement>('[data-ordenar]');
    if (sel) sel.value = v;
    location.assign(urlDe(consulta(form)));
  });
}

// ---------- modos Grade | Lista | Mapa
const resultados = document.querySelector<HTMLElement>('[data-resultados]');
const mapaBloco = document.querySelector<HTMLElement>('[data-mapa-lista]');
let mapaPronto = false;

async function montarMapa(): Promise<void> {
  if (mapaPronto || !mapaBloco) return;
  mapaPronto = true;
  const caixa = mapaBloco.querySelector<HTMLElement>('[data-mapa-caixa]');
  if (!caixa) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/css/leaflet-1.9.4.css';
  document.head.appendChild(css);
  const L = (await import('leaflet')).default;
  interface Pin { slug: string; nome: string; n: number; lat: number; lon: number; href: string }
  const pins = JSON.parse(mapaBloco.dataset.pins ?? '[]') as Pin[];
  const mapa = L.map(caixa, { scrollWheelZoom: false, zoomControl: true, attributionControl: true, dragging: !L.Browser.mobile }).setView([-24.012, -46.42], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 16, minZoom: 10, attribution: '© OpenStreetMap' }).addTo(mapa);
  const limites: [number, number][] = pins.map((p) => [p.lat, p.lon]);
  const camada = L.layerGroup().addTo(mapa);
  // Pins próximos viram UM círculo com a soma (cluster de bairros): nenhum alvo de toque fica sobre outro (mín. 44 px entre centros).
  const desenhar = (): void => {
    camada.clearLayers();
    const grupos: { itens: Pin[]; x: number; y: number }[] = [];
    for (const p of pins) {
      const pt = mapa.latLngToContainerPoint([p.lat, p.lon]);
      const g = grupos.find((q) => Math.hypot(q.x - pt.x, q.y - pt.y) < 48);
      if (g) {
        g.x = (g.x * g.itens.length + pt.x) / (g.itens.length + 1);
        g.y = (g.y * g.itens.length + pt.y) / (g.itens.length + 1);
        g.itens.push(p);
      } else grupos.push({ itens: [p], x: pt.x, y: pt.y });
    }
    for (const g of grupos) {
      const n = g.itens.reduce((t, p) => t + p.n, 0);
      const pos = mapa.containerPointToLatLng([g.x, g.y]);
      const nomes = g.itens.map((p) => p.nome).join(', ');
      const icone = L.divIcon({ className: 'pin-bairro', html: `<span class="pin-bairro-n">${n}</span>`, iconSize: [44, 44], iconAnchor: [22, 22] });
      const m = L.marker(pos, { icon: icone, title: `${nomes}: ${n} ${n === 1 ? 'imóvel' : 'imóveis'}`, keyboard: true }).addTo(camada);
      const pop = document.createElement('div');
      for (const p of g.itens) {
        const linha = document.createElement('p');
        linha.className = 'pin-pop-linha';
        const forte = document.createElement('strong');
        forte.textContent = `${p.nome}: `;
        const a = document.createElement('a');
        a.href = p.href;
        a.textContent = `ver ${p.n} ${p.n === 1 ? 'imóvel' : 'imóveis'}`;
        linha.append(forte, a);
        pop.append(linha);
      }
      m.bindPopup(pop);
    }
  };
  mapa.on('zoomend', desenhar);
  if (limites.length > 1) mapa.fitBounds(limites, { padding: [48, 48], maxZoom: 14 });
  else if (limites.length === 1) mapa.setView(limites[0], 14);
  desenhar();
  setTimeout(() => {
    mapa.invalidateSize();
    desenhar();
  }, 50);
}

function definirVisao(v: 'grade' | 'lista' | 'mapa', atualizarUrl = true): void {
  if (!lista) return;
  lista.dataset.visao = v;
  document.querySelectorAll<HTMLElement>('[data-visao-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.visaoBtn === v)));
  document.querySelector('[data-barra-mapa]')?.setAttribute('aria-pressed', String(v === 'mapa'));
  resultados?.classList.toggle('grade--horizontal', v === 'lista');
  if (mapaBloco) mapaBloco.hidden = v !== 'mapa';
  if (v === 'mapa') void montarMapa();
  const campo = form?.querySelector<HTMLInputElement>('[data-campo-visao]');
  if (campo) {
    campo.value = v === 'grade' ? '' : v;
    campo.disabled = v === 'grade';
  }
  if (atualizarUrl) {
    const u = new URL(location.href);
    if (v === 'grade') u.searchParams.delete('visao');
    else u.searchParams.set('visao', v);
    history.replaceState(null, '', u);
  }
}
document.querySelectorAll<HTMLElement>('[data-visao-btn]').forEach((b) => b.addEventListener('click', () => definirVisao(b.dataset.visaoBtn as 'grade' | 'lista' | 'mapa')));
document.querySelector('[data-barra-mapa]')?.addEventListener('click', () => definirVisao(lista?.dataset.visao === 'mapa' ? 'grade' : 'mapa'));
if (lista?.dataset.visao === 'mapa') definirVisao('mapa', false);

// ---------- "Carregar mais": traz os cartões da próxima página (HTML do servidor) e os junta à grade
const botaoMais = document.querySelector<HTMLAnchorElement>('[data-carregar-mais]');
if (botaoMais && resultados) {
  const live = document.querySelector<HTMLElement>('[data-live]');
  const status = document.querySelector<HTMLElement>('[data-status]');
  let carregando = false;
  botaoMais.addEventListener('click', async (ev) => {
    ev.preventDefault();
    if (carregando) return;
    carregando = true;
    botaoMais.setAttribute('aria-busy', 'true');
    botaoMais.textContent = 'Carregando…';
    const esqueletos = Array.from({ length: 3 }, () => {
      const e = document.createElement('article');
      e.className = 'card card--esqueleto';
      e.setAttribute('aria-hidden', 'true');
      e.innerHTML = '<div class="card-foto"></div><div class="card-corpo"><span class="esq-linha"></span><span class="esq-linha esq-linha--g"></span><span class="esq-linha esq-linha--m"></span></div>';
      resultados.append(e);
      return e;
    });
    try {
      const r = await fetch(botaoMais.href, { headers: { Accept: 'text/html' } });
      if (!r.ok) throw new Error(String(r.status));
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      const novos = [...doc.querySelectorAll<HTMLElement>('[data-resultados] > article.card')];
      esqueletos.forEach((e) => e.remove());
      const frag = document.createDocumentFragment();
      novos.forEach((n) => frag.append(document.importNode(n, true)));
      resultados.append(frag);
      document.dispatchEvent(new CustomEvent('laupp:cards'));
      const proximo = doc.querySelector<HTMLAnchorElement>('[data-carregar-mais]');
      if (proximo) {
        botaoMais.href = proximo.getAttribute('href') ?? '';
        botaoMais.textContent = 'Carregar mais 20 imóveis';
        botaoMais.removeAttribute('aria-busy');
      } else {
        botaoMais.closest('.mais-wrap')?.remove();
      }
      const total = resultados.querySelectorAll('article.card:not(.card--esqueleto)').length;
      if (live) live.textContent = `${novos.length} imóveis adicionados`;
      if (status) status.textContent = status.textContent?.replace(/mostrando \d+ de/, `mostrando ${total} de`) ?? '';
      novos[0] && resultados.querySelectorAll<HTMLAnchorElement>('article.card h2 a, article.card h3 a')[total - novos.length]?.focus({ preventScroll: false });
    } catch {
      esqueletos.forEach((e) => e.remove());
      botaoMais.textContent = 'Não carregou. Tentar de novo';
      botaoMais.removeAttribute('aria-busy');
    } finally {
      carregando = false;
    }
  });
}
export {};
