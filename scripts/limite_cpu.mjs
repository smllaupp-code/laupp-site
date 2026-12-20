// REV21 (03/12/2026): limite de CPU por pedido do Pages Functions (limits.cpu_ms). SÓ vale no plano Workers Paid (US$5/mês):
// no plano grátis o teto é 10 ms e um valor maior pode fazer o deploy falhar. Por isso fica DESLIGADO por padrão e só entra com
// a variável de ambiente LAUPP_CPU_MS (milissegundos, inteiro de 50 a 300000) definida por quem publica depois que o Samuel pagar.
export function limitesCpu(valor) {
  if (valor === undefined || valor === null || String(valor).trim() === '') return {};
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 50 || n > 300000) {
    throw new Error(`LAUPP_CPU_MS invalido (${valor}): use um inteiro de 50 a 300000 ms, ou deixe vazio para desligar.`);
  }
  return { limits: { cpu_ms: n } };
}
