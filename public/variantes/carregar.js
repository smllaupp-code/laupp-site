// Comparação de skills de design: SÓ na prévia (laupp-site-preview). ?v=<nome> carrega /variantes/<nome>.css; ?v=0 volta ao original.
(function () {
  try {
    if (location.hostname.indexOf('preview') < 0) return;
    var q = new URLSearchParams(location.search).get('v');
    if (q === '0') { sessionStorage.removeItem('variante'); return; }
    var v = q || sessionStorage.getItem('variante');
    if (!v || !/^[a-z0-9-]{2,30}$/.test(v)) return;
    sessionStorage.setItem('variante', v);
    document.documentElement.setAttribute('data-variante', v);
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = '/variantes/' + v + '.css';
    document.head.appendChild(l);
  } catch (e) { /* prévia: sem variante */ }
})();
