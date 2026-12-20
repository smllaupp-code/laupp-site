// 14/11/2026 (auditoria visual A2): o WhatsApp flutuante não pode cobrir campo de formulário nem o rodapé no celular.
// Some (com transição) enquanto um formulário, o rodapé ou o campo em foco estiver na tela; volta quando sai. Só no celular/tablet.
const zap = document.querySelector<HTMLElement>('[data-zap-flut]');
if (zap) {
  const mq = window.matchMedia('(max-width: 899px)');
  const visiveis = new Set<Element>();
  let emFoco = false;
  const aplicar = (): void => zap.classList.toggle('zap-flut--recuado', mq.matches && (emFoco || visiveis.size > 0));
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((es) => {
      for (const e of es) (e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target));
      aplicar();
    });
    document.querySelectorAll('form:not([role="search"]), .rodape').forEach((el) => obs.observe(el));
  }
  const campo = (t: EventTarget | null): boolean => t instanceof HTMLElement && t.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea, select');
  document.addEventListener('focusin', (e) => { emFoco = campo(e.target); aplicar(); });
  document.addEventListener('focusout', () => { emFoco = false; aplicar(); });
  mq.addEventListener('change', aplicar);
}
