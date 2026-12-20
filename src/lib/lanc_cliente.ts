// Funções do navegador para os lançamentos (sem importar o JSON: os dados vêm do <script type="application/json">).
import type { LancCliente } from './lanc';
import { cabeNoBolso, type LancBolso } from './lanc_calc';

export type Bolso = { cabe: boolean; parcela: number; faltaEntrada: number; base: 'direto' | 'banco' };

export function lerDados(id = 'lanc-dados'): LancCliente[] {
  const el = document.getElementById(id);
  if (!el?.textContent) return [];
  try {
    const v = JSON.parse(el.textContent);
    return Array.isArray(v) ? (v as LancCliente[]) : [];
  } catch {
    return [];
  }
}

/** "R$ 12.345,67" / "12345" / "12.345" → número; vazio → NaN. */
export function lerValor(s: string): number {
  const limpo = (s || '').replace(/[^\d,]/g, '').replace(',', '.');
  return limpo ? Number(limpo) : Number.NaN;
}

const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
export const brl0 = (v: number) => `R$ ${nf0.format(Math.round(v))}`;

/** Máscara simples de moeda inteira enquanto digita (sem centavos). */
export function mascararMoeda(el: HTMLInputElement): void {
  const d = el.value.replace(/\D/g, '').slice(0, 10);
  el.value = d ? nf0.format(Number(d)) : '';
}

/** Entrada vazia = entrada mínima da tabela; renda vazia = sem limite. */
export function calcBolso(l: LancCliente, entrada: number, renda: number): Bolso {
  const e = Number.isFinite(entrada) && entrada >= 0 ? entrada : l.entrada;
  const r = Number.isFinite(renda) && renda > 0 ? renda : Number.POSITIVE_INFINITY;
  const alvo: LancBolso = { total: l.total, entrada: l.entrada, parcela: l.parcela, mod: l.mod, saldo: l.saldo };
  const res = cabeNoBolso(alvo, e, r);
  return { cabe: res.cabe, parcela: res.parcela, faltaEntrada: res.faltaEntrada, base: res.base };
}

export function textoBolso(b: Bolso): string {
  const p = `Parcela estimada ${brl0(b.parcela)}${b.base === 'banco' ? ' (banco)' : ''}. `;
  if (b.cabe) return `${p}Cabe no seu bolso.`;
  if (b.faltaEntrada > 0) return `${p}Falta ${brl0(b.faltaEntrada)} de entrada.`;
  return `${p}A parcela passa de 30% da sua renda.`;
}

/** Carrega o Leaflet (JS do bundle + CSS de /css) só quando a caixa do mapa aparece. */
export function quandoVisivel(el: Element, fn: () => void): void {
  if (!('IntersectionObserver' in window)) {
    fn();
    return;
  }
  const obs = new IntersectionObserver((itens) => {
    if (!itens.some((i) => i.isIntersecting)) return;
    obs.disconnect();
    fn();
  }, { rootMargin: '200px' });
  obs.observe(el);
}

export async function carregarLeaflet() {
  if (!document.querySelector('link[data-leaflet]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/css/leaflet-1.9.4.css';
    css.dataset.leaflet = '1';
    document.head.appendChild(css);
  }
  return (await import('leaflet')).default;
}

export const ATRIBUICAO_OSM = '© <a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer" target="_blank">OpenStreetMap</a>';

/** Leaflet + markercluster (plugin UMD precisa do L global). Carregado só na visão Mapa da lista. */
export async function carregarLeafletCluster() {
  if (!document.querySelector('link[data-leaflet-cluster]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/css/markercluster-1.5.3.css';
    css.dataset.leafletCluster = '1';
    document.head.appendChild(css);
  }
  const L = await carregarLeaflet();
  (globalThis as unknown as { L: unknown }).L = L;
  await import('leaflet.markercluster');
  return L;
}

/** "R$ 71 mil" para o marcador do mapa. */
export const entradaMil = (v: number) => `R$ ${Math.round(v / 1000)} mil`;
