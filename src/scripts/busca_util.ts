// Utilitários dos formulários de busca (home e lista): URL limpa com vírgulas, milhar nos valores e contagem ao vivo.
export const soDigitos = (v: string): string => v.replace(/\D/g, '');
export const milhar = (v: string): string => (v ? Number(v).toLocaleString('pt-BR') : '');
const NUMERICOS = new Set(['min', 'max', 'amin', 'amax']);

/** Lê o formulário e devolve a query limpa: vírgulas nos campos multi, sem vazios nem padrões. */
export function consulta(f: HTMLFormElement, incluirVisao = true): URLSearchParams {
  const multi = new Map<string, string[]>();
  for (const [k, v] of new FormData(f).entries()) {
    if (typeof v !== 'string') continue;
    let valor = v.trim();
    if (NUMERICOS.has(k)) valor = soDigitos(valor);
    if (!valor) continue;
    if (k === 'ordem' && valor === 'recentes') continue;
    if (k === 'visao' && (!incluirVisao || valor === 'grade')) continue;
    multi.set(k, [...(multi.get(k) ?? []), valor]);
  }
  const sp = new URLSearchParams();
  for (const [k, vs] of multi) sp.set(k, [...new Set(vs)].join(','));
  return sp;
}

export function urlDe(f: HTMLFormElement, sp: URLSearchParams): string {
  const s = sp.toString().replace(/%2C/gi, ',');
  return `${f.action ? new URL(f.action).pathname : '/imoveis'}${s ? `?${s}` : ''}`;
}

/** Máscara de milhar enquanto digita (campos com data-moeda). */
export function mascaraMoeda(raiz: ParentNode): void {
  raiz.querySelectorAll<HTMLInputElement>('[data-moeda]').forEach((c) => {
    c.value = milhar(soDigitos(c.value));
    c.addEventListener('input', () => {
      const pos = c.selectionStart ?? c.value.length;
      const antes = c.value.length;
      c.value = milhar(soDigitos(c.value));
      const delta = c.value.length - antes;
      c.setSelectionRange(Math.max(0, pos + delta), Math.max(0, pos + delta));
    });
  });
}

/** Atualiza o rótulo "Ver N imóveis" com debounce de 250 ms, falando com /api/contagem (cache em memória no servidor). */
export function contagemAoVivo(f: HTMLFormElement): () => void {
  const rotulo = f.querySelector<HTMLElement>('[data-ver-txt]');
  let timer: number | undefined;
  let pedido = 0;
  return () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(async () => {
      const meu = ++pedido;
      const sp = consulta(f, false);
      try {
        const r = await fetch(`/api/contagem${sp.toString() ? `?${sp.toString().replace(/%2C/gi, ',')}` : ''}`, { headers: { Accept: 'application/json' } });
        if (!r.ok || meu !== pedido) return;
        const { total } = (await r.json()) as { total: number | null };
        if (typeof total === 'number' && rotulo) rotulo.textContent = total === 0 ? 'Nenhum imóvel com esses filtros' : (f.matches('[data-busca-home]') ? `Ver ${total} ${total === 1 ? 'imóvel pronto' : 'imóveis prontos'}` : `Buscar (${total})`);
      } catch {
        /* sem rede: o botão continua enviando o filtro normalmente */
      }
    }, 250);
  };
}
