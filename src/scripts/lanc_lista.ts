// /lancamentos: filtros (bairro, dormitórios, vagas, ano de entrega, financiamento), "cabe no meu bolso",
// seleção para comparar (vai para /lancamentos/comparar?s=a,b,c) e mapa com os prédios (Leaflet sob demanda).
// Filtros ficam na URL (?bairro=&dorms=&vagas=&ano=&fin=) para o link poder ser compartilhado.
import { ATRIBUICAO_OSM, brl0, calcBolso, carregarLeafletCluster, entradaMil, lerDados, lerValor, mascararMoeda, textoBolso } from '../lib/lanc_cliente';

const MAX_CMP = 3;
const dados = lerDados();
const porSlug = new Map(dados.map((d) => [d.slug, d]));
const form = document.getElementById('lc-filtros') as HTMLFormElement | null;
const cards = [...document.querySelectorAll<HTMLElement>('.lc-card[data-lanc]')];
const contador = document.getElementById('lc-contador');
const vazio = document.getElementById('lc-vazio');
const resBolso = document.getElementById('lc-res');
const inEntrada = document.getElementById('lc-entrada') as HTMLInputElement | null;
const inRenda = document.getElementById('lc-renda') as HTMLInputElement | null;
const soCabe = document.getElementById('lc-so-cabe') as HTMLInputElement | null;

function valores(): Record<string, string> {
  const q: Record<string, string> = {};
  form?.querySelectorAll<HTMLSelectElement>('select[data-k]').forEach((s) => {
    q[s.dataset.k ?? ''] = s.value;
  });
  return q;
}

function lerUrl(): void {
  const p = new URLSearchParams(location.search);
  form?.querySelectorAll<HTMLSelectElement>('select[data-k]').forEach((s) => {
    const v = p.get(s.dataset.k ?? '');
    if (v && [...s.options].some((o) => o.value === v)) s.value = v;
  });
}

let visao: 'grade' | 'mapa' = new URLSearchParams(location.search).get('visao') === 'mapa' ? 'mapa' : 'grade';

function gravarUrl(q: Record<string, string>): void {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v) p.set(k, v);
  if (visao === 'mapa') p.set('visao', 'mapa');
  const s = p.toString();
  history.replaceState(null, '', s ? `?${s}` : location.pathname);
}

// ------------------------------------------------------------- faixas de valor (2 pontas: renda, entrada, valor total)
const blocosFaixa = [...document.querySelectorAll<HTMLElement>('[data-faixa]')];
function pontas(bloco: HTMLElement): [HTMLInputElement, HTMLInputElement] {
  return [bloco.querySelector('input[data-ponta="min"]') as HTMLInputElement, bloco.querySelector('input[data-ponta="max"]') as HTMLInputElement];
}
/** Só devolve a faixa que o cliente mexeu (a cheia não filtra nada). */
function faixas(): Record<string, [number, number]> {
  const r: Record<string, [number, number]> = {};
  for (const bl of blocosFaixa) {
    const [a, b] = pontas(bl);
    if (!a || !b) continue;
    if (Number(a.value) > Number(a.min) || Number(b.value) < Number(b.max)) r[bl.dataset.faixa ?? ''] = [Number(a.value), Number(b.value)];
  }
  return r;
}
function pintarFaixa(bl: HTMLElement, mexido?: HTMLInputElement): void {
  const [a, b] = pontas(bl);
  if (!a || !b) return;
  if (Number(a.value) > Number(b.value)) {
    if (mexido === a) a.value = b.value;
    else b.value = a.value;
  }
  const min = Number(a.min);
  const tam = Number(a.max) - min || 1;
  const dupla = bl.querySelector<HTMLElement>('.lc-dupla');
  dupla?.style.setProperty('--a', `${((Number(a.value) - min) / tam) * 100}%`);
  dupla?.style.setProperty('--b', `${((Number(b.value) - min) / tam) * 100}%`);
  const out = bl.querySelector('output');
  if (out) out.textContent = `${brl0(Number(a.value))} — ${brl0(Number(b.value))}`;
}
blocosFaixa.forEach((bl) => {
  pontas(bl).forEach((inp) =>
    inp?.addEventListener('input', () => {
      pintarFaixa(bl, inp);
      aplicar();
    }),
  );
  pintarFaixa(bl);
});

// ------------------------------------------------------------- ordenar
const grade = document.getElementById('lc-grade');
const selOrdem = document.getElementById('lc-ordem') as HTMLSelectElement | null;
const dataNum = (d: string) => Number(d.split('/').reverse().join(''));
function ordenar(): void {
  if (!grade || !selOrdem) return;
  const k = selOrdem.value;
  const chave = (el: HTMLElement): number => {
    const l = porSlug.get(el.dataset.lanc ?? '');
    if (!l) return 0;
    if (k === 'total') return l.total;
    if (k === 'entrada') return l.entrada;
    if (k === 'renda') return l.renda;
    if (k === 'atualizado') return -dataNum(l.atualizado);
    return l.ano * 1e7 + l.entrada;
  };
  [...cards].sort((x, y) => chave(x) - chave(y)).forEach((c) => grade.appendChild(c));
}
selOrdem?.addEventListener('change', ordenar);
document.getElementById('lc-buscar')?.addEventListener('click', () => {
  aplicar();
  document.getElementById('lc-lista-t')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

function aplicar(): void {
  const q = valores();
  const ent = inEntrada ? lerValor(inEntrada.value) : Number.NaN;
  const ren = inRenda ? lerValor(inRenda.value) : Number.NaN;
  const bolsoAtivo = Number.isFinite(ent) || Number.isFinite(ren);
  let visiveis = 0;
  const slugsVisiveis = new Set<string>();
  let cabem = 0;
  let candidatos = 0;
  for (const c of cards) {
    const l = porSlug.get(c.dataset.lanc ?? '');
    if (!l) continue;
    let ok = true;
    if (q.bairro && l.bairro !== q.bairro) ok = false;
    if (q.dorms && !l.dorms.map(String).includes(q.dorms)) ok = false;
    if (q.vagas && !l.vagas.map(String).includes(q.vagas)) ok = false;
    if (q.ano && String(l.ano) !== q.ano) ok = false;
    if (q.fin && !(l.mod === q.fin || l.mod === 'ambos')) ok = false;
    if (q.mar === 'sim' && !l.frenteMar) ok = false;
    if (q.mar === 'nao' && l.frenteMar) ok = false;
    for (const [k, [a, b]] of Object.entries(faixas())) {
      const v = k === 'renda' ? l.renda : k === 'entrada' ? l.entrada : l.total;
      if (v < a || v > b) ok = false;
    }
    const caixa = c.querySelector<HTMLElement>('[data-bolso]');
    if (bolsoAtivo) {
      const b = calcBolso(l, ent, ren);
      if (ok) {
        candidatos++;
        if (b.cabe) cabem++;
      }
      if (soCabe?.checked && !b.cabe) ok = false;
      if (caixa) {
        caixa.hidden = false;
        caixa.className = `lc-bolso-res ${b.cabe ? 'ok' : 'nao'}`;
        caixa.textContent = textoBolso(b);
      }
    } else if (caixa) {
      caixa.hidden = true;
      caixa.textContent = '';
    }
    c.hidden = !ok;
    if (ok) {
      visiveis++;
      slugsVisiveis.add(l.slug);
    }
  }
  visiveisAtuais = slugsVisiveis;
  mapa?.atualizar(slugsVisiveis);
  if (contador) contador.textContent = `${visiveis} ${visiveis === 1 ? 'lançamento' : 'lançamentos'}`;
  if (vazio) vazio.hidden = visiveis > 0;
  if (resBolso) {
    resBolso.textContent = !bolsoAtivo
      ? ''
      : cabem
        ? `${cabem} de ${candidatos} cabe${cabem > 1 ? 'm' : ''} no seu bolso${Number.isFinite(ren) ? ` com renda de ${brl0(ren)}` : ''}. Estimativa: o banco decide taxa e prazo.`
        : `Nenhum dos ${candidatos} cabe ainda. Desmarque "Mostrar só o que cabe" para ver quanto falta em cada um.`;
  }
  gravarUrl(q);
}

// ------------------------------------------------------------- comparar
const barra = document.getElementById('lc-barra-cmp');
const linkCmp = document.getElementById('lc-link-cmp') as HTMLAnchorElement | null;
const textoCmp = document.getElementById('lc-texto-cmp');
const caixasCmp = [...document.querySelectorAll<HTMLInputElement>('input[data-cmp-lanc]')];

function atualizarCmp(): void {
  const sel = caixasCmp.filter((i) => i.checked).map((i) => i.dataset.cmpLanc ?? '');
  caixasCmp.forEach((i) => {
    i.disabled = !i.checked && sel.length >= MAX_CMP;
  });
  if (!barra || !linkCmp || !textoCmp) return;
  barra.hidden = sel.length === 0;
  textoCmp.textContent = sel.length < 2 ? 'Escolha mais 1 para comparar' : `${sel.length} selecionados`;
  linkCmp.href = `/lancamentos/comparar?s=${encodeURIComponent(sel.join(','))}`;
  linkCmp.toggleAttribute('aria-disabled', sel.length < 2);
  linkCmp.hidden = sel.length < 2;
}
caixasCmp.forEach((i) => i.addEventListener('change', atualizarCmp));
document.getElementById('lc-limpar-cmp')?.addEventListener('click', () => {
  caixasCmp.forEach((i) => {
    i.checked = false;
  });
  atualizarCmp();
});

// ------------------------------------------------------------- mapa (alternador Grade/Mapa, cluster, pin = entrada)
interface MapaPronto { atualizar(slugs: Set<string>): void }
let mapa: MapaPronto | null = null;
let iniciando = false;
let visiveisAtuais = new Set(dados.map((d) => d.slug));
const caixaMapa = document.getElementById('lc-mapa');
const secMapa = document.getElementById('lm-mapa-sec');
const contMapa = document.getElementById('lm-cont');
const btnGrade = document.getElementById('lm-grade');
const btnMapa = document.getElementById('lm-mapa-btn');

async function iniciarMapa(): Promise<void> {
  if (mapa || iniciando || !caixaMapa) return;
  iniciando = true;
  const L = await carregarLeafletCluster();
  caixaMapa.textContent = '';
  const m = L.map(caixaMapa, { scrollWheelZoom: false, dragging: !L.Browser.mobile }).setView([-24.0, -46.42], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, minZoom: 11, attribution: ATRIBUICAO_OSM }).addTo(m);
  m.once('focus', () => m.scrollWheelZoom.enable());
  const L2 = L as unknown as { markerClusterGroup: (o: object) => { clearLayers(): void; addLayers(l: unknown[]): void; getBounds(): unknown }; };
  const grupo = L2.markerClusterGroup({ maxClusterRadius: 60, disableClusteringAtZoom: 17, showCoverageOnHover: false });
  m.addLayer(grupo as never);
  const marcadores = new Map<string, unknown>();
  for (const p of dados) {
    if (typeof p.lat !== 'number' || typeof p.lng !== 'number') continue;
    const box = document.createElement('div');
    box.className = 'lm-pop';
    if (p.thumb) {
      const img = document.createElement('img');
      img.className = 'lm-pop-foto';
      img.src = p.thumb;
      img.alt = p.thumbAlt || '';
      img.width = 220;
      img.loading = 'lazy';
      box.append(img);
    }
    const a = document.createElement('a');
    a.href = p.url;
    const nome = document.createElement('b');
    nome.textContent = p.nome;
    a.append(nome);
    const info = document.createElement('div');
    info.textContent = `${p.bairro} · entrada a partir de ${brl0(p.entrada)} · entrega ${p.entrega.toLowerCase()}${p.aprox ? ' · ponto aproximado' : ''}`;
    const ri = document.createElement('div');
    ri.textContent = p.ri ? `Registro de incorporação ${p.ri.replace(/^R\.?I\.?\s*/i, '')}` : ''; // release 1: sigla explicada
    box.append(a, info, ri);
    const icone = L.divIcon({ className: 'lm-pinwrap', html: `<div class="lm-pin">${entradaMil(p.entrada)}</div>`, iconSize: [76, 26], iconAnchor: [38, 13] });
    marcadores.set(p.slug, L.marker([p.lat, p.lng], { icon: icone, title: p.nome, alt: `${p.nome}, entrada a partir de ${brl0(p.entrada)}`, keyboard: true }).bindPopup(box));
  }
  mapa = {
    atualizar(slugs) {
      const lista = [...marcadores.entries()].filter(([s]) => slugs.has(s)).map(([, mk]) => mk);
      grupo.clearLayers();
      grupo.addLayers(lista);
      if (contMapa) contMapa.textContent = `${lista.length} ${lista.length === 1 ? 'empreendimento' : 'empreendimentos'} no mapa`;
      if (lista.length) m.fitBounds(grupo.getBounds() as never, { padding: [40, 40], maxZoom: 15 });
    },
  };
  m.invalidateSize();
  mapa.atualizar(visiveisAtuais);
}

function definirVisao(v: 'grade' | 'mapa'): void {
  visao = v;
  if (grade) grade.hidden = v === 'mapa';
  if (secMapa) secMapa.hidden = v !== 'mapa';
  btnGrade?.setAttribute('aria-pressed', String(v === 'grade'));
  btnMapa?.setAttribute('aria-pressed', String(v === 'mapa'));
  gravarUrl(valores());
  if (v === 'mapa') void iniciarMapa().then(() => mapa?.atualizar(visiveisAtuais));
}
btnGrade?.addEventListener('click', () => definirVisao('grade'));
btnMapa?.addEventListener('click', () => definirVisao('mapa'));

// ------------------------------------------------------------- início
lerUrl();
form?.addEventListener('change', aplicar);
form?.addEventListener('submit', (e) => e.preventDefault());
[inEntrada, inRenda].forEach((el) =>
  el?.addEventListener('input', () => {
    mascararMoeda(el);
    aplicar();
  }),
);
soCabe?.addEventListener('change', aplicar);
document.getElementById('lc-limpar')?.addEventListener('click', () => {
  form?.reset();
  blocosFaixa.forEach((bl) => {
    const [a, b] = pontas(bl);
    if (a) a.value = a.min;
    if (b) b.value = b.max;
    pintarFaixa(bl);
  });
  if (inEntrada) inEntrada.value = '';
  if (inRenda) inRenda.value = '';
  aplicar();
});
aplicar();
atualizarCmp();
if (visao === 'mapa') definirVisao('mapa');
