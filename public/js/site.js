// Laupp Imóveis — JS mínimo do site (sem dependências). Nada aqui chama a API do ImobDeal.
(function () {
  'use strict';
  var raiz = document.documentElement;
  var CHAVE = 'laupp-tema';

  // ---------- tema: 09/11 (Samuel) o site fica SÓ no claro; o escuro e o seletor saíram.
  raiz.setAttribute('data-theme', 'light');
  try { localStorage.removeItem(CHAVE); } catch (e) { /* aparelho sem armazenamento */ }

  // ---------- galeria: contador do trilho e visor de fotos
  var trilho = document.querySelector('[data-trilho]');
  var contador = document.querySelector('[data-contador]');
  if (trilho && contador) {
    // Total real de fotos (o trilho só traz as primeiras no HTML; as demais abrem no visor).
    var total = Number(trilho.getAttribute('data-total')) || trilho.children.length;
    trilho.addEventListener('scroll', function () {
      var n = Math.round(trilho.scrollLeft / Math.max(1, trilho.clientWidth)) + 1;
      contador.textContent = Math.min(n, total) + ' / ' + total;
    }, { passive: true });
  }
  var visor = document.querySelector('[data-visor]');
  if (visor && typeof visor.showModal === 'function') {
    var origemFoco = null;
    document.querySelectorAll('[data-abrir-visor]').forEach(function (b) {
      b.addEventListener('click', function () {
        origemFoco = b;
        visor.showModal();
        var alvo = visor.querySelector('[data-n="' + b.getAttribute('data-abrir-visor') + '"]');
        if (alvo) { alvo.loading = 'eager'; alvo.scrollIntoView({ block: 'start' }); }
      });
    });
    visor.querySelector('[data-fechar-visor]').addEventListener('click', function () { visor.close(); });
    visor.addEventListener('close', function () { if (origemFoco) origemFoco.focus(); });
  }

  // ---------- origem da visita (UTM e ids de clique) para o lead: só nesta aba (sessionStorage), sem cookie
  var CHAVE_ORIGEM = 'laupp-origem';
  var CHAVES_ORIGEM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid'];
  // Mesma regra do servidor (src/lib/origem.ts): só caracteres seguros e no máximo 200 por valor. O servidor revalida de qualquer jeito.
  function limparOrigem(v) { return String(v).replace(/[^\p{L}\p{N} _.~:\/+%|,@=-]/gu, '').trim().slice(0, 200); }
  var origem = null;
  try { origem = JSON.parse(sessionStorage.getItem(CHAVE_ORIGEM) || 'null'); } catch (e) { origem = null; }
  var parametros = null;
  try {
    var sp = new URLSearchParams(location.search);
    CHAVES_ORIGEM.forEach(function (k) {
      var v = sp.get(k) ? limparOrigem(sp.get(k)) : '';
      if (v) { parametros = parametros || {}; parametros[k] = v; }
    });
  } catch (e) { parametros = null; }
  // Guarda na 1ª página da aba; uma visita NOVA com UTM ou id de clique na URL (outro anúncio na mesma aba) substitui a anterior.
  if (!origem || parametros) {
    origem = parametros || {};
    try {
      if (document.referrer) {
        var ref = new URL(document.referrer);
        if (ref.hostname !== location.hostname) origem.referrer = limparOrigem(ref.hostname);
      }
      origem.entrada = limparOrigem(location.pathname);
      sessionStorage.setItem(CHAVE_ORIGEM, JSON.stringify(origem));
    } catch (e) { /* sem armazenamento: segue sem origem */ }
  }
  document.querySelectorAll('[data-origem]').forEach(function (campo) { campo.value = JSON.stringify(origem || {}); });

  // ---------- Turnstile (anti-robô da Cloudflare): carrega só quando o formulário aparece na tela ou recebe foco
  var turnstileCarregado = false;
  function carregarTurnstile() {
    if (turnstileCarregado || !document.querySelector('[data-turnstile]')) return;
    turnstileCarregado = true;
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    s.async = true; s.defer = true;
    document.head.appendChild(s);
  }
  // Só quando a pessoa começa a preencher (foco, toque ou tecla no formulário): não pesa na abertura da página.
  var formsLead = document.querySelectorAll('form[data-lead]');
  formsLead.forEach(function (f) {
    ['focusin', 'pointerdown', 'keydown'].forEach(function (ev) { f.addEventListener(ev, carregarTurnstile, { once: true, passive: true }); });
  });
  function tokenTurnstile(form) {
    var campo = form.querySelector('[name="cf-turnstile-response"]');
    return campo ? campo.value : '';
  }
  // Espera o token por até 6 s (o desafio costuma levar 1–3 s); sem token o servidor ainda aceita, marcado para conferência.
  function esperarToken(form) {
    return new Promise(function (ok) {
      if (!form.querySelector('[data-turnstile]') || tokenTurnstile(form)) return ok();
      carregarTurnstile();
      var t0 = Date.now();
      var i = setInterval(function () { if (tokenTurnstile(form) || Date.now() - t0 > 6000) { clearInterval(i); ok(); } }, 250);
    });
  }

  // ---------- formulário de contato (envio por fetch; sem JS ele envia normal)
  formsLead.forEach(function (form) {
    var aviso = form.querySelector('[data-aviso]');
    var zap = form.querySelector('[data-zap-resposta]');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      limparErros();
      var nome = form.elements.nome.value.trim();
      var tel = form.elements.telefone.value.replace(/\D/g, '');
      // Caixa de aceite (LGPD) quando a página mostra (lançamentos, Palazzo, venda): o servidor também exige.
      var aceite = form.querySelector('input[name="lgpd"]');
      if (nome.length < 2) return mostrar('Informe seu nome.', true, form.elements.nome);
      if (tel.length < 10) return mostrar('Informe um WhatsApp válido com DDD.', true, form.elements.telefone);
      if (aceite && !aceite.checked) return mostrar('Marque a autorização de contato (LGPD) para enviar.', true, aceite);
      var botao = form.querySelector('button[type="submit"]');
      botao.disabled = true;
      esperarToken(form).then(function () {
      var dados = {};
      new FormData(form).forEach(function (v, k) { dados[k] = v; });
      // API de Conversões (09/11): o mesmo id vai ao servidor e ao Pixel do navegador (a Meta conta uma vez só).
      dados.evento_id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now() + '-' + Math.random().toString(36).slice(2, 10));
      return fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(dados) })
        .then(function (r) { return r.json().catch(function () { return { ok: false, mensagem: 'Erro ao enviar. Chame no WhatsApp, por favor.' }; }); })
        .then(function (j) {
          mostrar(j.mensagem || (j.ok ? 'Enviado.' : 'Erro ao enviar.'), !j.ok);
          if (zap && j.whatsapp) { zap.href = j.whatsapp; zap.hidden = false; }
          if (j.ok) { form.reset(); form.querySelectorAll('[data-origem]').forEach(function (c) { c.value = JSON.stringify(origem || {}); }); }
          if (j.ok) document.dispatchEvent(new CustomEvent('laupp:lead', { detail: { codigo: dados.codigo || '', contexto: dados.contexto || '', eventoId: dados.evento_id } }));
        })
        .catch(function () { mostrar('Sem conexão. Tente de novo ou chame no WhatsApp.', true); })
        .finally(function () {
          botao.disabled = false;
          try { if (window.turnstile) window.turnstile.reset(form.querySelector('[data-turnstile]')); } catch (e) { /* ok */ }
        });
      });
    });
    // Erro ligado ao campo (leitor de tela): aria-invalid + aria-describedby apontando para o aviso.
    function limparErros() {
      form.querySelectorAll('[aria-invalid]').forEach(function (c) {
        c.removeAttribute('aria-invalid');
        if (aviso.id && c.getAttribute('aria-describedby') === aviso.id) c.removeAttribute('aria-describedby');
      });
    }
    function mostrar(msg, erro, campo) {
      aviso.textContent = msg;
      aviso.classList.toggle('erro', !!erro);
      aviso.classList.toggle('ok', !erro);
      if (campo) {
        campo.setAttribute('aria-invalid', 'true');
        if (aviso.id && !campo.getAttribute('aria-describedby')) campo.setAttribute('aria-describedby', aviso.id);
        campo.focus();
      }
    }
  });
})();
