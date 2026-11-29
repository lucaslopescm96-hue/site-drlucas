/* fx.js — interações do site Dr. Lucas Monteiro (sem bibliotecas externas) */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = w.matchMedia && w.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var ZOOM_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8M10.5 7.5v6M7.5 10.5h6"/></svg>';

  /* 1. Barra de progresso de leitura (artigos) + cabeçalho com sombra + botão voltar ao topo */
  var header = $('header.top');
  var bar = null;
  if ($('.art')) { bar = d.createElement('div'); bar.className = 'fx-progress'; bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar); }
  var topBtn = d.createElement('button');
  topBtn.type = 'button'; topBtn.className = 'fx-top'; topBtn.setAttribute('aria-label', 'Voltar ao topo');
  topBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  topBtn.addEventListener('click', function () { w.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  d.body.appendChild(topBtn);
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    w.requestAnimationFrame(function () {
      var y = w.scrollY || root.scrollTop;
      if (header) header.classList.toggle('fx-scrolled', y > 8);
      topBtn.classList.toggle('on', y > 900);
      if (bar) { var max = root.scrollHeight - w.innerHeight; bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')'; }
      ticking = false;
    });
  }
  w.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* 2. Selo na foto do médico */
  var photo = $('.hero .photo');
  if (photo && !$('.fx-badge', photo)) {
    var b = d.createElement('div'); b.className = 'fx-badge'; b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<i></i><span>Cirurgião Geral<br><small style="font-weight:600;opacity:.8">RQE 151732</small></span>';
    photo.appendChild(b);
  }

  /* 3. Dica no botão do WhatsApp */
  var wa = $('.wa-float');
  if (wa && !$('.fx-tip', wa)) { var t = d.createElement('span'); t.className = 'fx-tip'; t.setAttribute('aria-hidden', 'true'); t.textContent = 'Agende pelo WhatsApp'; wa.appendChild(t); }

  /* 4. Revelar ao rolar — só o que ainda está abaixo da tela (evita "piscar" no carregamento) */
  if (!reduce && 'IntersectionObserver' in w) {
    var groups = [
      ['section.band h2, section.band .sub, .art h2', 0],
      ['.grid > .card', 70], ['.posts > .pcard', 60], ['.post', 0],
      ['.tl li', 90], ['.chips li', 80], ['.about > div:first-child > p', 40],
      ['.info > *', 50], ['.mapbox', 0], ['.hosp .note, #convenios p:not(.sub)', 0],
      ['.art figure, .art .stud, .art .alert, .art .tbl, .art .cta, .art .author, .art .toc', 0],
      ['.faq details', 50], ['.steps li', 80], ['.related li', 40]
    ];
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    var vh = w.innerHeight;
    groups.forEach(function (g) {
      var parentCount = new Map();
      $$(g[0]).forEach(function (el) {
        if (el.classList.contains('fx-rv')) return;
        if (el.getBoundingClientRect().top < vh * 0.92) return; // já visível: fica como está
        var p = el.parentNode, i = parentCount.get(p) || 0; parentCount.set(p, i + 1);
        el.classList.add('fx-rv');
        if (el.matches('.about > div:first-child > p')) el.classList.add('fx-l');
        if (el.matches('.mapbox')) el.classList.add('fx-r');
        el.style.setProperty('--d', Math.min(i % 6, 5) * g[1] / 1000 + 's');
        io.observe(el);
      });
    });
  }

  /* 5. Menu: destaca a seção visível (página inicial) e o item do índice nos artigos */
  function spy(links, offset) {
    var map = links.map(function (a) { var id = decodeURIComponent((a.getAttribute('href') || '').split('#')[1] || ''); return [a, id && d.getElementById(id)]; })
      .filter(function (x) { return x[1]; });
    if (map.length && map[0][1].tagName === 'SECTION') {
      // seções sem link no menu (ex.: "Tire suas dúvidas") também contam, para não destacar o item errado
      $$('main section[id]').forEach(function (sec) { if (!map.some(function (m) { return m[1] === sec; })) map.push([null, sec]); });
      map.sort(function (a, b) { return a[1].compareDocumentPosition(b[1]) & 4 ? -1 : 1; });
    }
    if (!map.length) return;
    function upd() {
      var cur = null, y = w.innerHeight * offset;
      map.forEach(function (m) { if (m[1].getBoundingClientRect().top <= y) cur = m[0]; });
      map.forEach(function (m) { if (m[0]) m[0].classList.toggle('fx-active', m[0] === cur); });
    }
    w.addEventListener('scroll', function () { w.requestAnimationFrame(upd); }, { passive: true }); upd();
  }
  spy($$('header.top nav a[href^="#"]'), 0.35);
  spy($$('.toc a[href^="#"]'), 0.3);

  /* 6. Efeito "luz" que segue o mouse nos cartões + inclinação 3D da foto */
  if (finePointer && !reduce) {
    $$('.card').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    if (photo) {
      var img = $('img', photo);
      photo.addEventListener('pointermove', function (e) {
        var r = photo.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        img.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg'); img.style.setProperty('--rx', (-y * 14).toFixed(2) + 'deg');
      });
      photo.addEventListener('pointerleave', function () { img.style.setProperty('--ry', '0deg'); img.style.setProperty('--rx', '0deg'); });
    }
  }

  /* 7. Ondinha ao clicar nos botões */
  if (!reduce) {
    d.addEventListener('pointerdown', function (e) {
      var btn = e.target.closest && e.target.closest('.btn'); if (!btn) return;
      var r = btn.getBoundingClientRect(), s = Math.max(r.width, r.height), sp = d.createElement('span');
      sp.className = 'fx-ripple'; sp.style.width = sp.style.height = s + 'px';
      sp.style.left = (e.clientX - r.left - s / 2) + 'px'; sp.style.top = (e.clientY - r.top - s / 2) + 'px';
      btn.appendChild(sp); setTimeout(function () { sp.remove(); }, 650);
    });
  }

  /* 8. Perguntas frequentes abrindo e fechando suavemente */
  if (!reduce) {
    $$('.faq details').forEach(function (det) {
      var sum = $('summary', det); if (!sum) return;
      var body = d.createElement('div'); body.className = 'fx-body';
      while (sum.nextSibling) body.appendChild(sum.nextSibling);
      det.appendChild(body);
      sum.addEventListener('click', function (e) {
        e.preventDefault();
        if (det.open) {
          body.style.height = body.scrollHeight + 'px'; body.offsetHeight;
          body.style.height = '0px'; body.style.opacity = '0';
          body.addEventListener('transitionend', function f(ev) { if (ev.propertyName !== 'height') return; det.open = false; body.style.height = ''; body.style.opacity = ''; body.removeEventListener('transitionend', f); });
        } else {
          det.open = true; var h = body.scrollHeight;
          body.style.height = '0px'; body.style.opacity = '0'; body.offsetHeight;
          body.style.height = h + 'px'; body.style.opacity = '1';
          body.addEventListener('transitionend', function f(ev) { if (ev.propertyName !== 'height') return; body.style.height = ''; body.removeEventListener('transitionend', f); });
        }
      });
    });
  }

  /* 9. Visualizador: clicar em ilustrações e fotos abre em tela cheia */
  var lb = null, lastFocus = null;
  function closeLb() {
    if (!lb) return; var el = lb; lb = null; el.classList.remove('on'); d.body.classList.remove('fx-lock');
    setTimeout(function () { el.remove(); }, 300); if (lastFocus) lastFocus.focus();
  }
  function openLb(node, caption, isPhoto) {
    lastFocus = d.activeElement;
    lb = d.createElement('div'); lb.className = 'fx-lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', caption || 'Imagem ampliada');
    var st = d.createElement('div'); st.className = 'stage' + (isPhoto ? ' photo-st' : '');
    var clone = node.cloneNode(true); clone.removeAttribute('style'); clone.removeAttribute('loading');
    if (clone.tagName.toLowerCase() === 'svg') {
      // evita ids duplicados dentro do clone
      var html = clone.outerHTML;
      $$('[id]', clone).map(function (n) { return n.id; }).forEach(function (o) {
        var nn = o + '-lb';
        html = html.split('id="' + o + '"').join('id="' + nn + '"').split('#' + o + ')').join('#' + nn + ')').split('"#' + o + '"').join('"#' + nn + '"');
      });
      var tmp = d.createElement('div'); tmp.innerHTML = html; clone = tmp.firstElementChild;
    }
    st.appendChild(clone); lb.appendChild(st);
    if (caption) { var p = d.createElement('p'); p.textContent = caption; lb.appendChild(p); }
    var x = d.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.innerHTML = '&times;'; lb.appendChild(x);
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target === x || st.contains(e.target)) closeLb(); });
    d.body.appendChild(lb); d.body.classList.add('fx-lock');
    w.requestAnimationFrame(function () { lb && lb.classList.add('on'); }); x.focus();
  }
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });
  function zoomable(el, getNode, getCap, isPhoto) {
    if (!el || el.dataset.fxZoom) return; el.dataset.fxZoom = '1';
    el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button');
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'Ampliar imagem: ' + (getCap() || ''));
    if (!isPhoto && !$('.fx-zoomhint', el)) { var h = d.createElement('span'); h.className = 'fx-zoomhint'; h.setAttribute('aria-hidden', 'true'); h.innerHTML = ZOOM_ICON; el.appendChild(h); }
    function go(e) { if (e.target.closest && e.target.closest('a')) return; e.preventDefault(); openLb(getNode(), getCap(), isPhoto); }
    el.addEventListener('click', go);
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') go(e); });
  }
  $$('.art figure').forEach(function (f) {
    var svg = $('svg', f), img = $('img', f), cap = $('figcaption', f);
    if (!svg && !img) return;
    zoomable(f, function () { return svg || img; }, function () { return cap ? cap.textContent.trim() : ''; }, !!img && !svg);
  });
  $$('.card .thumb').forEach(function (t) {
    var svg = $('svg', t);
    zoomable(t, function () { return svg; }, function () { var ti = $('title', svg); return ti ? ti.textContent : ''; });
  });
  var docImg = $('.hero .photo img');
  if (docImg) zoomable(docImg, function () { return docImg; }, function () { return 'Dr. Lucas Lopes de Campos Monteiro — Cirurgião Geral'; }, true);
  var clin = $('img.clinica');
  if (clin) {
    var wrapC = d.createElement('div'); wrapC.className = 'fx-clip'; clin.parentNode.insertBefore(wrapC, clin); wrapC.appendChild(clin);
    zoomable(clin, function () { return clin; }, function () { return clin.alt; }, true);
  }
})();
