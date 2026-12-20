// Painel de links curtos: busca /api/w/consulta com o token digitado (guardado só na aba, sessionStorage).
(function () {
  var f = document.getElementById('f'), msg = document.getElementById('msg'), saida = document.getElementById('saida');
  var tok = document.getElementById('token');
  try { tok.value = sessionStorage.getItem('lk_tok') || ''; } catch (e) {}
  function dh(iso) { return iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—'; }
  function tabela(titulo, cab, linhas) {
    var h = document.createElement('h2'); h.textContent = titulo; saida.appendChild(h);
    var w = document.createElement('div'); w.className = 'rolagem';
    var t = document.createElement('table'), th = t.createTHead().insertRow();
    cab.forEach(function (c) { var x = document.createElement('th'); x.textContent = c; th.appendChild(x); });
    var tb = t.createTBody();
    linhas.forEach(function (l) { var r = tb.insertRow(); l.forEach(function (v) { var c = r.insertCell(); c.textContent = v; if (v === 0 || v === '0') c.className = 'zero'; }); });
    w.appendChild(t); saida.appendChild(w);
  }
  f.addEventListener('submit', function (ev) {
    ev.preventDefault(); msg.textContent = 'Carregando...'; saida.textContent = '';
    try { sessionStorage.setItem('lk_tok', tok.value); } catch (e) {}
    var q = '?dias=' + document.getElementById('dias').value, p = document.getElementById('parceira').value.trim();
    if (p) q += '&parceira=' + encodeURIComponent(p);
    fetch('/api/w/consulta' + q, { headers: { Authorization: 'Bearer ' + tok.value }, cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok) { msg.textContent = x.j.erro || 'Erro'; return; }
        msg.textContent = 'Desde ' + dh(x.j.desde) + ' · prévias de link (não contam): ' + x.j.previas;
        tabela('Por parceira', ['Parceira', 'Links', 'Cliques', 'Pessoas (IPs)', 'Primeiro', 'Último'], x.j.por_parceira.map(function (r) { return [r.parceira, r.links, r.cliques, r.pessoas, dh(r.primeiro), dh(r.ultimo)]; }));
        tabela('Por lead', ['Parceira', 'Lead', 'Links', 'Cliques', 'Opções clicadas', 'Primeiro', 'Último'], x.j.por_lead.map(function (r) { return [r.parceira, r.lead, r.links, r.cliques, r.opcoes || '—', dh(r.primeiro), dh(r.ultimo)]; }));
        tabela('Por dia', ['Dia', 'Parceira', 'Cliques'], x.j.por_dia.map(function (r) { return [r.dia, r.parceira, r.cliques]; }));
      })
      .catch(function () { msg.textContent = 'Sem conexão.'; });
  });
})();
