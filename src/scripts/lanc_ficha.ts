// Ficha do lançamento: simulador (SAC/Price/renda) e mini-mapa do prédio (Leaflet sob demanda).
import { arredondarRenda, parcelaPrice, parcelaSAC, rendaNecessaria } from '../lib/lanc_calc';
import { ATRIBUICAO_OSM, brl0, carregarLeaflet, lerValor, mascararMoeda, quandoVisivel } from '../lib/lanc_cliente';

// ------------------------------------------------------------- simulador
const sim = document.querySelector<HTMLFormElement>('[data-sim]');
if (sim) {
  const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
  const inValor = $<HTMLInputElement>('[data-sim-valor]');
  const inEntrada = $<HTMLInputElement>('[data-sim-entrada]');
  const inPrazo = $<HTMLInputElement>('[data-sim-prazo]');
  const inTaxa = $<HTMLInputElement>('[data-sim-taxa]');
  const outros = Number(sim.dataset.outros) || 0;
  const regua = $<HTMLInputElement>('[data-sim-regua]');
  const zapSim = $<HTMLAnchorElement>('[data-sim-zap]');
  const pinta = (sel: string, txt: string) => {
    const el = $(sel);
    if (el) el.textContent = txt;
  };
  const calcular = () => {
    const valor = lerValor(inValor?.value ?? '');
    const entrada = lerValor(inEntrada?.value ?? '') || 0;
    const prazo = Math.min(420, Math.max(12, Math.round(Number((inPrazo?.value ?? '').replace(/\D/g, '')) || 420)));
    const taxa = Number((inTaxa?.value ?? '').replace(',', '.')) || 11.5;
    const fin = Math.max(0, (Number.isFinite(valor) ? valor : 0) - entrada - outros);
    if (zapSim && sim.dataset.numero) {
      const msg = `Olá, Samuel! Fiz uma simulação do ${sim.dataset.nome ?? 'lançamento'} no site: entrada de ${brl0(entrada)}, financiando ${brl0(fin)} em ${prazo} meses (juros de ${taxa}% ao ano). Pode me ajudar? *Consulte condições e taxas.`;
      zapSim.href = `https://wa.me/${sim.dataset.numero}?text=${encodeURIComponent(msg)}`;
    }
    if (regua && Number.isFinite(entrada)) regua.value = String(Math.min(Math.max(entrada, Number(regua.min)), Number(regua.max)));
    if (!fin) {
      ['[data-sim-fin]', '[data-sim-sac]', '[data-sim-price]', '[data-sim-renda]'].forEach((s) => pinta(s, '—'));
      return;
    }
    const sac = parcelaSAC(fin, prazo, taxa);
    pinta('[data-sim-fin]', brl0(fin));
    pinta('[data-sim-sac]', brl0(sac));
    pinta('[data-sim-price]', brl0(parcelaPrice(fin, prazo, taxa)));
    pinta('[data-sim-renda]', brl0(arredondarRenda(rendaNecessaria(sac))));
  };
  [inValor, inEntrada].forEach((el) =>
    el?.addEventListener('input', () => {
      mascararMoeda(el);
      calcular();
    }),
  );
  regua?.addEventListener('input', () => {
    if (inEntrada) inEntrada.value = Number(regua.value).toLocaleString('pt-BR');
    calcular();
  });
  [inPrazo, inTaxa].forEach((el) => el?.addEventListener('input', calcular));
  sim.addEventListener('submit', (e) => e.preventDefault());
  calcular();
}

// ------------------------------------------------------------- mini-mapa
const caixa = document.querySelector<HTMLElement>('[data-lc-mapa]');
if (caixa) {
  quandoVisivel(caixa, async () => {
    const lat = Number(caixa.dataset.lat);
    const lng = Number(caixa.dataset.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const L = await carregarLeaflet();
    caixa.textContent = '';
    const aprox = caixa.dataset.aprox === '1';
    const mapa = L.map(caixa, { scrollWheelZoom: false, dragging: !L.Browser.mobile }).setView([lat, lng], aprox ? 15 : 16);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, minZoom: 11, attribution: ATRIBUICAO_OSM }).addTo(mapa);
    if (aprox) L.circle([lat, lng], { radius: 250, color: '#c1a075', weight: 2, fillColor: '#c1a075', fillOpacity: 0.2 }).addTo(mapa);
    else L.circleMarker([lat, lng], { radius: 10, color: '#0e2a38', weight: 2, fillColor: '#c1a075', fillOpacity: 0.95 }).addTo(mapa);
  });
}
