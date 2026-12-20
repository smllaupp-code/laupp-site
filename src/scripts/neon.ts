// Assinatura neon: escreve (traço), fica acesa 2 s, apaga piscando e recomeça. Começa DEPOIS da 1ª pintura e da fonte cursiva
// (Great Vibes, OFL, só as letras usadas). Prévia: ?neon=dourado|gelo|azul e ?neon_modo=loop|uma|desligada.
// Movimento reduzido no sistema = assinatura estática.
export function ligarNeon(el: HTMLElement | null): void {
  if (!el) return;
  const p = new URLSearchParams(location.search);
  const cor = p.get('neon') ?? el.dataset.cor ?? 'dourado';
  const modo = p.get('neon_modo') ?? el.dataset.modo ?? 'loop';
  if (['dourado', 'gelo', 'azul'].includes(cor)) el.dataset.cor = cor;
  if (modo === 'desligada') {
    el.hidden = true;
    return;
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.classList.add('estatico');
    return;
  }
  if (modo === 'uma') {
    let ja = false;
    try {
      ja = sessionStorage.getItem('laupp:neon-visto') === '1';
      sessionStorage.setItem('laupp:neon-visto', '1');
    } catch {
      /* sem armazenamento: mostra */
    }
    if (ja) {
      el.hidden = true;
      return;
    }
    el.style.setProperty('--repeticoes', '1');
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Great+Vibes&display=block&text=' + encodeURIComponent('SLimóveis');
  const carregou = new Promise<void>((r) => {
    link.onload = () => r();
    link.onerror = () => r();
  });
  document.head.append(link);
  const iniciar = (): void => {
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('pronto')));
  };
  const fonte = carregou.then(() => document.fonts?.load('96px "Great Vibes"', 'SLimóveis'));
  void Promise.race([fonte, new Promise((r) => setTimeout(r, 2500))]).then(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(iniciar, { timeout: 800 });
    else setTimeout(iniciar, 200);
  });
}
