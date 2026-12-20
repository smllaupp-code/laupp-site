// Título da home que se ESCREVE (Samuel, 09/11 noite): "Imóveis em Praia Grande" → apaga só a 1ª palavra → "Casa" →
// "Apartamento" → "Você em Praia Grande" e PARA (uma rodada por carregamento). "em Praia Grande" nunca se mexe no texto.
// - SEO: o HTML do servidor já traz "Imóveis em Praia Grande"; este script só troca a palavra no navegador.
// - Acessibilidade: o H1 tem aria-label fixo e a linha animada é aria-hidden; com "reduzir movimento" vai direto para "Você".
// - Layout: a largura da frase mais longa fica reservada no CSS (h1::before com data-reserva) — a busca abaixo não se mexe.
// - Cada letra entra com opacidade + leve subida + desfoque (160 ms, curva suave); cursor fino dourado só enquanto digita.
// Sem biblioteca (CSP): setTimeout + classes CSS (correcoes_0911b.css).

const DIGITA_MS = 70; // por letra, escrevendo
const APAGA_MS = 40; // por letra, apagando
const PAUSA_MS = 1400; // entre frases
const INICIO_MS = 1400; // "Imóveis" já vem escrito: pausa antes de começar a apagar
const SAIDA_CURSOR_MS = 900; // o cursor fica um pouco no fim e some devagar

const esperar = (ms: number): Promise<void> => new Promise((ok) => window.setTimeout(ok, ms));

/** Espera a aba ficar visível (não anima com a aba em segundo plano; retoma de onde parou). */
const visivel = (): Promise<void> =>
  document.visibilityState === 'visible'
    ? Promise.resolve()
    : new Promise((ok) => {
        const v = (): void => {
          if (document.visibilityState !== 'visible') return;
          document.removeEventListener('visibilitychange', v);
          ok();
        };
        document.addEventListener('visibilitychange', v);
      });

function letra(c: string): HTMLSpanElement {
  const s = document.createElement('span');
  s.className = 'hero3-letra';
  s.textContent = c;
  return s;
}

async function apagar(palavra: HTMLElement): Promise<void> {
  // Converte o texto inicial em letras uma única vez (o servidor entrega texto puro).
  if (palavra.childElementCount === 0 && palavra.textContent) {
    const txt = palavra.textContent;
    palavra.textContent = '';
    for (const c of txt) {
      const s = letra(c);
      s.classList.add('hero3-letra--fixa');
      palavra.append(s);
    }
  }
  while (palavra.lastChild) {
    await visivel();
    palavra.lastChild.remove();
    await esperar(APAGA_MS);
  }
}

async function escrever(palavra: HTMLElement, texto: string): Promise<void> {
  for (const c of texto) {
    await visivel();
    palavra.append(letra(c));
    await esperar(DIGITA_MS);
  }
}

async function rodar(palavra: HTMLElement, frases: string[]): Promise<void> {
  await esperar(INICIO_MS);
  palavra.classList.add('hero3-palavra--digitando');
  for (let n = 0; n < frases.length; n++) {
    await apagar(palavra);
    await esperar(PAUSA_MS / 5); // respiro curto com o cursor sozinho antes da palavra nova
    await escrever(palavra, frases[n]);
    if (n < frases.length - 1) await esperar(PAUSA_MS);
  }
  await esperar(SAIDA_CURSOR_MS);
  palavra.classList.add('hero3-palavra--fim');
  palavra.classList.remove('hero3-palavra--digitando');
}

function iniciar(): void {
  const palavra = document.querySelector<HTMLElement>('[data-digita]');
  const frases = (palavra?.dataset.digita ?? '').split('|').map((p) => p.trim()).filter(Boolean);
  if (!palavra || frases.length === 0) return;
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduzir) {
    palavra.textContent = frases[frases.length - 1];
    return;
  }
  void rodar(palavra, frases);
}

iniciar();
export {};
