// Invólucro do Pages (modo avançado), copiado para _worker.js/index.js por scripts/publicar_teste.mjs
// (junto com scripts/borda_cache.js -> _worker.js/borda_cache.js).
// 1) Guarda o env do request para src/lib/config.ts.
// 2) Cache de HTML na borda (Cache API) com TTL da FONTE ÚNICA scripts/borda_cache.js (60 s) + renovação antecipada.
// 3) Onda 1 (27/11/2026): stale-if-error. Cada 200 bom também vira RESERVA (24 h, chave própria); se a página falhar
//    (exceção, 5xx, 1102 do código, disjuntor do portal aberto), o visitante recebe a reserva (X-Laupp-Cache: STALE).
//    Sem reserva: 503 real com Retry-After, noindex e no-store. Só GET de página (não /api, área do cliente, sessão).
//    A lógica e os testes ficam em borda_cache.js (tests/onda1_estabilidade.test.mjs).
import servidor from './entry.mjs';
import { criarManipulador } from './borda_cache.js';
// 13/11/2026 (Samuel): registro/monitoramento de visitas DESLIGADO. Para religar: devolver a linha abaixo e a chamada.
// import { registrarVisita } from './registro_visitas.js';

const manipular = criarManipulador(servidor);

export default {
  async fetch(request, env, ctx) {
    globalThis.__LAUPP_ENV = env;
    // 12/11/2026: registro de acesso + alerta (antes do cache, conta toda visita)
    // try { ctx.waitUntil(registrarVisita(env, request)); } catch { /* nada */ }
    return manipular(request, env, ctx);
  },
};
