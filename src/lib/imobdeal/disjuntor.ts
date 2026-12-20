// Disjuntor (circuit breaker) do portal do ImobDeal (Onda 1, A3.4, 27/11/2026).
// 2 falhas seguidas → por DISJUNTOR_ABERTO_MS não chama o portal (a página usa a última cópia boa ou vira 503 → reserva do Worker).
// Passado o prazo, deixa a próxima chamada passar: sucesso fecha; falha abre de novo. Estado em memória (por isolate).

export const FALHAS_PARA_ABRIR = 2;
export const DISJUNTOR_ABERTO_MIN = 2;
export const DISJUNTOR_ABERTO_MS = DISJUNTOR_ABERTO_MIN * 60 * 1000;

export interface Disjuntor {
  podeChamar(): boolean;
  sucesso(): void;
  falha(): void;
}

export interface OpcoesDisjuntor {
  falhasParaAbrir?: number;
  abertoMs?: number;
  agora?: () => number;
}

export function criarDisjuntor(opcoes: OpcoesDisjuntor = {}): Disjuntor {
  const falhasParaAbrir = opcoes.falhasParaAbrir ?? FALHAS_PARA_ABRIR;
  const abertoMs = opcoes.abertoMs ?? DISJUNTOR_ABERTO_MS;
  const agora = opcoes.agora ?? (() => Date.now());
  let falhas = 0;
  let abertoAte = 0;
  return {
    podeChamar: () => agora() >= abertoAte,
    sucesso: () => {
      falhas = 0;
      abertoAte = 0;
    },
    falha: () => {
      falhas += 1;
      if (falhas >= falhasParaAbrir) abertoAte = agora() + abertoMs;
    },
  };
}
