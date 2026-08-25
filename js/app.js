/* app.js — router, vistas, carga fragmentada de datos y repaso espaciado. */
(function (w) {
  'use strict';

  var el = w.PGDrill.el, esc = w.PGDrill.esc;
  var Store = w.PGStore;
  var S = Store.state;

  var APP = document.getElementById('app');
  var TTL = document.getElementById('ttl');
  var SUB = document.getElementById('sub');
  var BACK = document.getElementById('back');
  var STREAK = document.getElementById('streak');
  var ALERT = document.getElementById('alert');
  var ACC = document.getElementById('accents');

  var ACCENT_CHARS = ['ã', 'õ', 'ç', 'á', 'é', 'í', 'ó', 'ú', 'â', 'ê', 'ô', 'à'];

  var COURSES = {
    pt: {
      name: 'Português brasileiro', es: 'Portugués brasileño', flag: '🇧🇷',
      dsc: 'Registro gaúcho de Porto Alegre. Consulta, centro cirúrgico, reunião de casos e vida real.',
      tabs: ['Regra', 'Drill', 'Vocabulário', 'Missão'],
      weeks: [
        ['Ordem das palavras e o sujeito oculto', 'Dónde va cada palabra y cuándo callar el "eu"'],
        ['Contar casos: perfeito vs imperfeito', 'Narrar un caso sin confundir los pasados'],
        ['Ortografia e falsos amigos', 'ç/ss/x/ch, la H, acentos y trampas clínicas'],
        ['Regência: as preposições certas', 'gostar DE, acostumar-se COM, submeter A'],
        ['Português clínico I — consulta e exame físico', 'Anamnese, dor, manobras, explicar o diagnóstico'],
        ['Português clínico II — centro cirúrgico e enfermaria', 'Instrumental, descrição operatória, evolução e alta'],
        ['Hipóteses, condicionais e discussão de casos', 'Futuro do subjuntivo automático y lenguaje académico'],
        ['Português informal e gaúcho', 'Cê, tá, né, bah, tchê, tri — habla real de POA']
      ]
    },
    en: {
      name: 'English', es: 'Inglés', flag: '🇺🇸',
      dsc: 'Papers, congresos y hombro/codo. Empieza con un test de nivel de 25 ítems.',
      tabs: ['Rule', 'Drill', 'Vocabulary', 'Mission'],
      weeks: [
        ['Sound and rhythm', 'Los sonidos y el ritmo que el español no tiene'],
        ['Tenses on autopilot', 'Present perfect vs past simple y compañía'],
        ['Los errores del hispanohablante', 'Falsos amigos, artículos, preposiciones, orden'],
        ['Shoulder and elbow English', 'Anatomía, patología, exploración, imaging, cirugía'],
        ['Presenting a case', 'Estructura, hedging, cifras y respuestas breves'],
        ['Reading and writing papers', 'IMRAD, abstract, métodos, resultados, editor'],
        ['Conference English', 'Charla, transiciones, Q&A y networking'],
        ['Professional and social fluency', 'Email, llamadas, entrevistas, phrasal verbs, humor']
      ]
    }
  };

  /* =========================================================
     utilidades
     ========================================================= */
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function epochDay(iso) {
    var p = (iso || today()).split('-');
    return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000);
  }
  function weekOf(day) { return Math.ceil(day / 6); }
  function dayRec(course, day) {
    var d = S.c[course].d;
    if (!d[day]) d[day] = { c: 0, t: 0, ac: 0, at: 0, done: 0, m: 0 };
    return d[day];
  }
  function courseStats(course) {
    var d = S.c[course].d, done = 0, ac = 0, at = 0;
    for (var k in d) { if (d[k].done) done++; ac += d[k].ac || 0; at += d[k].at || 0; }
    return { done: done, pct: at ? Math.round(ac / at * 100) : 0, ac: ac, at: at };
  }
  function streak() {
    var log = S.log || [];
    if (!log.length) return 0;
    var set = {}; log.forEach(function (x) { set[x] = 1; });
    var cur = epochDay(today());
    if (!set[isoFromEpoch(cur)]) { cur -= 1; if (!set[isoFromEpoch(cur)]) return 0; }
    var n = 0;
    while (set[isoFromEpoch(cur)]) { n++; cur--; }
    return n;
  }
  function isoFromEpoch(e) {
    var d = new Date(e * 86400000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function markToday() {
    var t = today();
    if (S.log.indexOf(t) === -1) { S.log.push(t); S.log.sort(); if (S.log.length > 500) S.log = S.log.slice(-500); }
  }

  /* =========================================================
     carga fragmentada
     ========================================================= */
  var cache = {};
  var inflight = {};

  // Abierto con doble clic (file://) el navegador prohibe fetch() sobre el disco:
  // ahi leemos data/bundle.js, que es una copia de los JSON cargada como script.
  // ?local=1 fuerza el mismo camino sobre http, para poder comprobarlo sin abrir file://
  var FILE_MODE = w.location.protocol === 'file:' || /[?&]local=1/.test(w.location.search);
  var bundleP = null;
  function loadBundle() {
    if (bundleP) return bundleP;
    bundleP = new Promise(function (res, rej) {
      if (w.PGBUNDLE) return res(w.PGBUNDLE);
      var sc = document.createElement('script');
      sc.src = 'data/bundle.js';
      sc.onload = function () {
        if (w.PGBUNDLE) res(w.PGBUNDLE);
        else rej(new Error('data/bundle.js no define el contenido'));
      };
      sc.onerror = function () { rej(new Error('falta data/bundle.js')); };
      document.head.appendChild(sc);
    });
    return bundleP;
  }

  function fromSource(key) {
    if (FILE_MODE) {
      return loadBundle().then(function (b) {
        if (!b[key]) throw new Error('el paquete local no trae ' + key);
        return b[key];
      });
    }
    return fetch('data/' + key + '.json', { cache: 'default' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  function loadWeek(course, wk) {
    var key = course + '-w' + wk;
    if (cache[key]) return Promise.resolve(cache[key]);
    if (inflight[key]) return inflight[key];
    var p = fromSource(key)
      .then(function (j) { cache[key] = j; delete inflight[key]; return j; })
      .catch(function (e) { delete inflight[key]; throw e; });
    inflight[key] = p;
    return p;
  }
  function prefetch(course, wk) {
    if (wk < 1 || wk > 8) return;
    var key = course + '-w' + wk;
    if (cache[key] || inflight[key]) return;
    if (w.requestIdleCallback) w.requestIdleCallback(function () { loadWeek(course, wk).catch(function () {}); }, { timeout: 4000 });
    else setTimeout(function () { loadWeek(course, wk).catch(function () {}); }, 1500);
  }
  function loadPlacement() {
    if (cache.placement) return Promise.resolve(cache.placement);
    return fromSource('en-placement').then(function (j) { cache.placement = j; return j; });
  }

  /* =========================================================
     barra de acentos
     ========================================================= */
  var accTarget = null;
  function accents(lang, input) {
    if (!lang || lang !== 'pt' || !input) { ACC.hidden = true; accTarget = null; return; }
    accTarget = input;
    if (!ACC.childNodes.length) {
      ACCENT_CHARS.forEach(function (ch) {
        ACC.appendChild(el('button', {
          type: 'button', tabindex: '-1',
          onmousedown: function (e) { e.preventDefault(); },
          onclick: function (e) { e.preventDefault(); insert(ch); }
        }, ch));
      });
    }
    ACC.hidden = false;
  }
  function insert(ch) {
    var i = accTarget;
    if (!i || !document.body.contains(i)) { ACC.hidden = true; return; }
    var s = i.selectionStart == null ? i.value.length : i.selectionStart;
    var e = i.selectionEnd == null ? s : i.selectionEnd;
    i.value = i.value.slice(0, s) + ch + i.value.slice(e);
    i.selectionStart = i.selectionEnd = s + ch.length;
    i.focus();
  }
  document.addEventListener('focusout', function (e) {
    if (e.target === accTarget) setTimeout(function () {
      if (document.activeElement !== accTarget) ACC.hidden = true;
    }, 180);
  });

  /* =========================================================
     repaso espaciado
     ========================================================= */
  function srsAdd(course, day, i) {
    var k = course + ':' + day + ':' + i;
    var f = null;
    for (var n = 0; n < S.srs.length; n++) if (S.srs[n].k === k) { f = S.srs[n]; break; }
    var due = epochDay(today()) + 1;
    if (f) { f.st = 0; f.due = due; }
    else S.srs.push({ k: k, c: course, d: day, i: i, st: 0, due: due });
  }
  function srsPass(k) {
    for (var n = 0; n < S.srs.length; n++) {
      if (S.srs[n].k !== k) continue;
      var r = S.srs[n];
      r.st = (r.st || 0) + 1;
      if (r.st >= 3) { S.srs.splice(n, 1); return; }
      r.due = epochDay(today()) + (r.st === 1 ? 3 : 7);
      return;
    }
  }
  function srsFail(k) {
    for (var n = 0; n < S.srs.length; n++) {
      if (S.srs[n].k !== k) continue;
      S.srs[n].st = 0; S.srs[n].due = epochDay(today()) + 1; return;
    }
  }
  function srsDue(course) {
    var t = epochDay(today());
    return S.srs.filter(function (r) { return (!course || r.c === course) && (r.due || 0) <= t; });
  }

  /* =========================================================
     router
     ========================================================= */
  var view = { n: 'home', p: {} };
  var busy = false;

  function go(n, p, replace) {
    view = { n: n, p: p || {} };
    try {
      var url = w.location.pathname + w.location.search + w.location.hash;
      if (replace) w.history.replaceState({ n: n, p: view.p }, '', url);
      else w.history.pushState({ n: n, p: view.p }, '', url);
    } catch (e) {}
    render();
  }
  w.addEventListener('popstate', function (e) {
    if (e.state && e.state.n) { view = { n: e.state.n, p: e.state.p || {} }; render(); }
    else { view = { n: 'home', p: {} }; render(); }
  });
  BACK.addEventListener('click', function () { w.history.back(); });

  function chrome(title, sub, showBack, course) {
    TTL.textContent = title;
    SUB.textContent = sub || '';
    BACK.hidden = !showBack;
    document.body.className = course === 'en' ? 'en' : (course === 'pt' ? 'pt' : '');
    var st = streak();
    STREAK.hidden = st < 1;
    STREAK.textContent = '🔥 ' + st;
  }

  var renderToken = 0;
  function render() {
    renderToken++;
    accents(null);
    if (w.PGAudio) w.PGAudio.stop();
    APP.innerHTML = '';
    var v = view.n;
    if (v === 'home') return vHome();
    if (v === 'course') return vCourse(view.p.c);
    if (v === 'day') return vDay(view.p.c, view.p.d, view.p.tab || 0);
    if (v === 'placement') return vPlacement();
    if (v === 'review') return vReview(view.p.c);
    if (v === 'data') return vData();
    vHome();
  }

  /* =========================================================
     vista: inicio
     ========================================================= */
  function vHome() {
    chrome('Poliglota Clínico', 'Portugués e inglés para el fellow', false, null);
    var c = el('div', { class: 'fade' });
    c.appendChild(el('div', { class: 'hero' }, [
      el('h1', { text: 'Poliglota Clínico' }),
      el('p', { text: 'Dos idiomas, tu hospital, seis días por semana.' })
    ]));

    ['pt', 'en'].forEach(function (k) {
      var cf = COURSES[k], st = courseStats(k);
      var due = srsDue(k).length;
      var b = el('button', { class: 'course', type: 'button', onclick: function () { openCourse(k); } });
      b.appendChild(el('div', { class: 'flag', text: cf.flag }));
      b.appendChild(el('div', { class: 'nm', text: cf.name }));
      b.appendChild(el('div', { class: 'dsc', text: cf.dsc }));
      b.appendChild(el('div', { class: 'bar' }, el('i', { style: 'width:' + Math.round(st.done / 48 * 100) + '%' })));
      var meta = el('div', { class: 'row', style: 'margin-top:8px;flex-wrap:wrap' });
      meta.appendChild(el('span', { class: 'pill', text: st.done + '/48 días' }));
      if (st.at) meta.appendChild(el('span', { class: 'pill', text: st.pct + '% acierto' }));
      if (due) meta.appendChild(el('span', { class: 'pill', text: due + ' de repaso' }));
      if (k === 'en' && S.c.en.lvl && S.c.en.lvl.score != null) meta.appendChild(el('span', { class: 'pill', text: 'Nivel ' + S.c.en.lvl.cefr }));
      b.appendChild(meta);
      c.appendChild(b);
    });

    c.appendChild(el('button', {
      class: 'list-btn', type: 'button', onclick: function () { go('data'); }
    }, [el('span', { class: 'lb-ic', text: '💾' }),
      el('span', { class: 'lb-t' }, [document.createTextNode('Progreso y copia de seguridad'),
        el('em', { text: 'Exportar, importar, tema, borrar' })])]));

    APP.appendChild(c);
  }

  function openCourse(k) {
    S.cur = k; Store.save();
    if (k === 'en' && !S.c.en.lvl) { go('placement'); return; }
    go('course', { c: k });
  }

  /* =========================================================
     vista: curso
     ========================================================= */
  function vCourse(course) {
    var cf = COURSES[course], st = courseStats(course);
    chrome(cf.name, st.done + ' de 48 días', true, course);
    var c = el('div', { class: 'fade' });

    var next = nextDay(course);
    prefetch(course, weekOf(next));

    c.appendChild(el('div', { class: 'stats' }, [
      el('div', { class: 'stat' }, [el('b', { text: String(st.done) }), el('span', { text: 'días' })]),
      el('div', { class: 'stat' }, [el('b', { text: st.at ? st.pct + '%' : '—' }), el('span', { text: 'acierto' })]),
      el('div', { class: 'stat' }, [el('b', { text: String(streak()) }), el('span', { text: 'racha' })])
    ]));

    c.appendChild(el('button', {
      class: 'btn primary', type: 'button', style: 'margin-bottom:10px',
      onclick: function () { go('day', { c: course, d: next, tab: 0 }); }
    }, (st.done ? 'Continuar' : 'Empezar') + ' · Día ' + next));

    var due = srsDue(course).length;
    c.appendChild(el('button', {
      class: 'list-btn', type: 'button', onclick: function () { go('review', { c: course }); }
    }, [el('span', { class: 'lb-ic', text: '🔁' }),
      el('span', { class: 'lb-t' }, [document.createTextNode('Repaso espaciado'),
        el('em', { text: due ? due + ' ejercicios te esperan hoy' : 'Nada pendiente por ahora' })])]));

    if (course === 'en' && S.c.en.lvl) {
      var lv = S.c.en.lvl;
      var hecho = lv.score !== null && lv.score !== undefined;
      c.appendChild(el('button', {
        class: 'list-btn', type: 'button', onclick: function () { go('placement'); }
      }, [el('span', { class: 'lb-ic', text: '🎯' }),
        el('span', { class: 'lb-t' }, [
          document.createTextNode(hecho ? 'Nivel ' + lv.cefr + ' · ' + lv.score + '/25' : 'Test de nivel pendiente'),
          el('em', { text: hecho ? 'Sugerido: empezar por la semana ' + lv.week + ' · repetir test'
                                 : 'Son 25 preguntas y te dice por qué semana empezar' })])]));
    }

    c.appendChild(el('h3', { class: 'card', style: 'background:none;border:0;padding:14px 2px 4px;margin:0' }, 'Programa'));

    var openW = weekOf(next);
    for (var i = 1; i <= 8; i++) c.appendChild(weekBlock(course, i, i === openW));
    APP.appendChild(c);
  }

  function nextDay(course) {
    var d = S.c[course].d;
    for (var i = 1; i <= 48; i++) if (!d[i] || !d[i].done) return i;
    return 48;
  }

  function weekBlock(course, wk, open) {
    var cf = COURSES[course], info = cf.weeks[wk - 1];
    var d = S.c[course].d, done = 0;
    for (var i = (wk - 1) * 6 + 1; i <= wk * 6; i++) if (d[i] && d[i].done) done++;

    var det = el('details', { class: 'wk', 'data-done': done === 6 ? '1' : '0' });
    if (open) det.open = true;
    var sum = el('summary');
    sum.appendChild(el('div', { class: 'wn', text: String(wk) }));
    sum.appendChild(el('div', { class: 'wt' }, [document.createTextNode(info[0]), el('em', { text: info[1] })]));
    sum.appendChild(el('div', { class: 'small', text: done + '/6' }));
    sum.appendChild(el('div', { class: 'chev', text: '›' }));
    det.appendChild(sum);

    var days = el('div', { class: 'days' });
    days.appendChild(el('div', { class: 'small', style: 'padding:8px 0' }, 'Cargando…'));
    det.appendChild(days);

    var filled = false;
    function fill() {
      if (filled) return; filled = true;
      loadWeek(course, wk).then(function (data) {
        days.innerHTML = '';
        data.days.forEach(function (day) {
          var rec = d[day.d];
          var cls = 'day' + (rec && rec.done ? ' done' : (rec && rec.t ? ' part' : ''));
          var b = el('button', { class: cls, type: 'button', onclick: function () { go('day', { c: course, d: day.d, tab: 0 }); } });
          b.appendChild(el('div', { class: 'dn', text: rec && rec.done ? '✓' : String(day.d) }));
          b.appendChild(el('div', { class: 'dt', text: day.title }));
          b.appendChild(el('div', { class: 'dp', text: rec && rec.t ? Math.round(rec.c / rec.t * 100) + '%' : (day.d % 6 === 0 ? 'repaso' : '') }));
          days.appendChild(b);
        });
        // Solo precargamos la semana siguiente a la que esta cursando, no todo lo que abra.
        if (wk === weekOf(nextDay(course))) prefetch(course, wk + 1);
      }).catch(function (e) {
        days.innerHTML = '';
        days.appendChild(el('div', { class: 'small', text: 'No se pudo cargar la semana ' + wk + ' (' + e.message + ').' }));
        days.appendChild(el('button', { class: 'btn sm', type: 'button', onclick: function () { filled = false; fill(); } }, 'Reintentar'));
      });
    }
    if (open) fill();
    det.addEventListener('toggle', function () { if (det.open) fill(); });
    return det;
  }

  /* =========================================================
     vista: día
     ========================================================= */
  function vDay(course, dayNum, tab) {
    var cf = COURSES[course];
    chrome('Día ' + dayNum, cf.weeks[weekOf(dayNum) - 1][0], true, course);
    var host = el('div', { class: 'fade' });
    host.appendChild(el('div', { class: 'card', style: 'text-align:center' }, 'Cargando el día…'));
    APP.appendChild(host);

    var token = renderToken;
    loadWeek(course, weekOf(dayNum)).then(function (data) {
      if (token !== renderToken) return;   // el usuario ya se fue a otra vista
      var day = null;
      data.days.forEach(function (x) { if (x.d === dayNum) day = x; });
      if (!day) throw new Error('día no encontrado');
      APP.innerHTML = '';
      APP.appendChild(dayUI(course, day, tab));
      if (weekOf(dayNum) === weekOf(nextDay(course))) prefetch(course, weekOf(dayNum) + 1);
    }).catch(function (e) {
      if (token !== renderToken) return;
      APP.innerHTML = '';
      APP.appendChild(el('div', { class: 'card' }, [
        el('h2', { text: 'No pude cargar este día' }),
        el('p', { class: 'muted', text: String(e.message) }),
        el('button', { class: 'btn', type: 'button', onclick: render }, 'Reintentar')
      ]));
    });
  }

  function dayUI(course, day, tab) {
    var cf = COURSES[course];
    var root = el('div');
    var tabs = el('div', { class: 'tabs', role: 'tablist' });
    var panel = el('div');
    var btns = [];

    cf.tabs.forEach(function (label, i) {
      var b = el('button', { class: 'tab', role: 'tab', type: 'button', 'aria-selected': i === tab ? 'true' : 'false',
        onclick: function () { select(i); } }, label);
      btns.push(b); tabs.appendChild(b);
    });
    root.appendChild(tabs);
    root.appendChild(panel);

    function select(i) {
      tab = i;
      btns.forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
      try { w.history.replaceState({ n: 'day', p: { c: course, d: day.d, tab: i } }, '', w.location.href); } catch (e) {}
      view.p.tab = i;
      panel.innerHTML = '';
      if (i === 0) panel.appendChild(paneRule(course, day));
      else if (i === 1) panel.appendChild(paneDrill(course, day, select));
      else if (i === 2) panel.appendChild(paneVocab(course, day));
      else panel.appendChild(paneMission(course, day));
      w.scrollTo(0, 0);
    }
    select(tab);
    return root;
  }

  function sayBtn(text, lang) {
    if (!w.PGAudio || !w.PGAudio.has(lang)) return null;
    return el('button', { class: 'say', type: 'button', 'aria-label': 'Escuchar',
      onclick: function () { w.PGAudio.say(text, lang); } }, '🔊');
  }

  /* --- pestaña Regra --- */
  function paneRule(course, day) {
    var c = el('div', { class: 'fade' });
    var card = el('div', { class: 'card' });
    card.appendChild(el('div', { class: 'small', text: 'Día ' + day.d + ' · semana ' + day.w }));
    card.appendChild(el('h2', { text: day.title }));
    card.appendChild(el('p', { class: 'rule-h', text: day.rule.h }));
    card.appendChild(el('p', { text: day.rule.body }));
    card.appendChild(el('h3', { text: 'Antes / después' }));
    (day.rule.pairs || []).forEach(function (p) {
      var row = el('div', { class: 'pair' });
      row.appendChild(el('span', { class: 'x', text: p[0] }));
      row.appendChild(el('span', { class: 'arw', text: '→' }));
      var right = el('span', { class: 'v' }, [document.createTextNode(p[1])]);
      row.appendChild(right);
      var s = sayBtn(p[1], course);
      if (s) { s.style.marginLeft = '6px'; right.appendChild(document.createTextNode(' ')); right.appendChild(s); }
      card.appendChild(row);
    });
    c.appendChild(card);
    c.appendChild(el('button', { class: 'btn primary', type: 'button',
      onclick: function () { go('day', { c: course, d: day.d, tab: 1 }, true); } }, 'Ir al drill →'));
    return c;
  }

  /* --- pestaña Drill --- */
  function paneDrill(course, day, select) {
    var c = el('div', { class: 'fade' });
    var mount = el('div');

    function start(list, full) {
      c.innerHTML = '';
      c.appendChild(mount);
      mount.innerHTML = '';
      w.PGDrill.run({
        mount: mount,
        items: list,
        onAnswer: function (item, ok) {
          var r = dayRec(course, day.d);
          r.at = (r.at || 0) + 1; if (ok) r.ac = (r.ac || 0) + 1;
          if (!ok) srsAdd(course, day.d, item.i);
          markToday();
          Store.save();
        },
        onFinish: function (res) {
          if (full && res.total === day.ex.length) {
            var r = dayRec(course, day.d);
            r.c = res.ok; r.t = res.total; r.done = 1; r.ts = Date.now();
            markToday(); Store.saveNow();
          }
        },
        onExit: function () { intro(); },
        doneMsg: 'Sin fallos. Pasa al vocabulario y a la misión.'
      });
    }

    function intro() {
      var rec = S.c[course].d[day.d];
      c.innerHTML = '';
      var card = el('div', { class: 'card' });
      card.appendChild(el('h2', { text: 'Drill · ' + day.ex.length + ' ejercicios' }));
      var prod = day.ex.filter(function (e) { return e.t !== 'mc'; }).length;
      card.appendChild(el('p', { class: 'muted', text: prod + ' de producción activa (corregir, traducir, dictado).' }));
      if (rec && rec.t) card.appendChild(el('p', { class: 'muted', text: 'Último resultado: ' + rec.c + '/' + rec.t + ' (' + Math.round(rec.c / rec.t * 100) + '%).' }));
      c.appendChild(card);
      c.appendChild(el('button', { class: 'btn primary', type: 'button', onclick: function () {
        start(day.ex.map(function (ex, i) {
          return { ex: ex, lang: course, i: i, label: 'Día ' + day.d + ' · ' + (i + 1) };
        }), true);
      } }, rec && rec.done ? 'Repetir el drill' : 'Empezar'));
      c.appendChild(el('button', { class: 'btn ghost', type: 'button', style: 'margin-top:10px',
        onclick: function () { select(2); } }, 'Saltar al vocabulario'));
    }

    intro();
    return c;
  }

  /* --- pestaña Vocabulário --- */
  function paneVocab(course, day) {
    var c = el('div', { class: 'fade' });
    c.appendChild(el('div', { class: 'card' }, [
      el('h2', { text: 'Vocabulário' }),
      el('p', { class: 'muted', text: 'Toca la tarjeta para girarla. El altavoz la pronuncia.' })
    ]));
    var grid = el('div', { class: 'vgrid' });
    (day.vocab || []).forEach(function (v) {
      var card = el('button', { class: 'flip', type: 'button' });
      var inner = el('div', { class: 'in' });
      var front = el('div', { class: 'f' }, [document.createTextNode(v[0]), el('div', { class: 'hint', text: 'tocar' })]);
      var back = el('div', { class: 'b' }, [document.createTextNode(v[1]), el('div', { class: 'hint', text: 'tocar' })]);
      inner.appendChild(front); inner.appendChild(back);
      card.appendChild(inner);
      card.addEventListener('click', function () { card.classList.toggle('on'); });
      var row = el('div');
      row.appendChild(card);
      var s = sayBtn(v[0], course);
      if (s) {
        s.className = 'say';
        s.style.marginTop = '6px';
        var wrap = el('div', { class: 'row', style: 'justify-content:flex-end' }, s);
        row.appendChild(wrap);
      }
      grid.appendChild(row);
    });
    c.appendChild(grid);
    c.appendChild(el('button', { class: 'btn', type: 'button', style: 'margin-top:12px',
      onclick: function () { go('day', { c: course, d: day.d, tab: 3 }, true); } }, 'Ver la misión →'));
    return c;
  }

  /* --- pestaña Missão --- */
  function paneMission(course, day) {
    var c = el('div', { class: 'fade' });
    var rec = dayRec(course, day.d);
    var m = el('div', { class: 'mission' });
    m.appendChild(el('div', { class: 'mh', text: COURSES[course].tabs[3] + ' de hoy' }));
    m.appendChild(el('p', { text: day.mission }));
    var btn = el('button', { class: 'btn ' + (rec.m ? '' : 'primary'), type: 'button' },
      rec.m ? '✓ Hecha — desmarcar' : 'Marcar como hecha');
    btn.addEventListener('click', function () {
      rec.m = rec.m ? 0 : 1;
      markToday(); Store.saveNow();
      btn.textContent = rec.m ? '✓ Hecha — desmarcar' : 'Marcar como hecha';
      btn.className = 'btn ' + (rec.m ? '' : 'primary');
    });
    m.appendChild(btn);
    c.appendChild(m);

    var nx = day.d < 48 ? day.d + 1 : null;
    if (nx) c.appendChild(el('button', { class: 'btn', type: 'button', style: 'margin-top:12px',
      onclick: function () { go('day', { c: course, d: nx, tab: 0 }); } }, 'Día ' + nx + ' →'));
    c.appendChild(el('button', { class: 'btn ghost', type: 'button', style: 'margin-top:10px',
      onclick: function () { go('course', { c: course }); } }, 'Volver al programa'));
    return c;
  }

  /* =========================================================
     vista: repaso espaciado
     ========================================================= */
  function vReview(course) {
    chrome('Repaso espaciado', COURSES[course].name, true, course);
    var due = srsDue(course);
    var c = el('div', { class: 'fade' });

    if (!due.length) {
      var pend = S.srs.filter(function (r) { return r.c === course; });
      c.appendChild(el('div', { class: 'card center' }, [
        el('h2', { text: 'Nada que repasar hoy' }),
        el('p', { class: 'muted', text: pend.length ? pend.length + ' ejercicio(s) volverán más adelante (1, 3 y 7 días).' : 'Cuando falles algo en un drill, aparecerá aquí a 1, 3 y 7 días.' })
      ]));
      c.appendChild(el('button', { class: 'btn', type: 'button', onclick: function () { go('course', { c: course }); } }, 'Volver'));
      APP.appendChild(c);
      return;
    }

    c.appendChild(el('div', { class: 'card center' }, [
      el('h2', { text: due.length === 1 ? 'Un ejercicio fallado' : due.length + ' ejercicios fallados' }),
      el('p', { class: 'muted', text: 'De días anteriores. Aciertos hoy → vuelven en 3 días; luego en 7; luego salen de la cola.' })
    ]));
    var startBtn = el('button', { class: 'btn primary', type: 'button' }, 'Empezar repaso');
    c.appendChild(startBtn);
    APP.appendChild(c);

    startBtn.addEventListener('click', function () {
      startBtn.disabled = true; startBtn.textContent = 'Cargando…';
      var weeks = {};
      due.forEach(function (r) { weeks[weekOf(r.d)] = 1; });
      Promise.all(Object.keys(weeks).map(function (k) { return loadWeek(course, +k); }))
        .then(function () {
          var items = [];
          due.forEach(function (r) {
            var data = cache[course + '-w' + weekOf(r.d)];
            if (!data) return;
            var day = null;
            data.days.forEach(function (x) { if (x.d === r.d) day = x; });
            if (!day || !day.ex[r.i]) return;
            items.push({ ex: day.ex[r.i], lang: course, i: r.i, k: r.k, label: 'Día ' + r.d });
          });
          if (!items.length) { S.srs = S.srs.filter(function (x) { return due.indexOf(x) === -1; }); Store.saveNow(); render(); return; }
          items.sort(function () { return Math.random() - 0.5; });
          APP.innerHTML = '';
          var mount = el('div');
          APP.appendChild(mount);
          w.PGDrill.run({
            mount: mount, items: items,
            doneMsg: 'Todo correcto: esos ejercicios vuelven dentro de unos días.',
            onAnswer: function (item, ok) {
              if (ok) srsPass(item.k); else srsFail(item.k);
              markToday(); Store.save();
            },
            onFinish: function () { Store.saveNow(); },
            onExit: function () { go('course', { c: course }, true); }
          });
        })
        .catch(function (e) {
          startBtn.disabled = false; startBtn.textContent = 'Reintentar';
          say('No se pudo cargar el repaso: ' + e.message, 'warn');
        });
    });
  }

  /* =========================================================
     vista: test de nivel de inglés
     ========================================================= */
  function vPlacement() {
    chrome('Test de nivel', 'Inglés · 25 ítems', true, 'en');
    var c = el('div', { class: 'fade' });
    c.appendChild(el('div', { class: 'card' }, [
      el('h2', { text: 'Antes de empezar: 25 preguntas' }),
      el('p', { class: 'muted', text: 'Gramática, vocabulario, inglés médico y lenguaje de papers. Sube de dificultad. Unos 6 minutos. Al final te doy un nivel MCER estimado y por qué semana empezar.' }),
      el('p', { class: 'small', text: 'Si no sabes, elige la que te suene: no penaliza fallar.' })
    ]));
    var b = el('button', { class: 'btn primary', type: 'button' }, 'Empezar el test');
    c.appendChild(b);
    c.appendChild(el('button', { class: 'btn ghost', type: 'button', style: 'margin-top:10px',
      onclick: function () {
        if (!S.c.en.lvl) {
          // Sin nivel no hay sugerencia de semana, pero el curso queda accesible igual.
          S.c.en.lvl = { score: null, cefr: '—', week: 1, ts: Date.now(), skipped: 1 };
          Store.saveNow();
        }
        go('course', { c: 'en' }, true);
      } }, S.c.en.lvl ? 'Saltar e ir al curso' : 'Hacerlo más tarde'));
    APP.appendChild(c);

    b.addEventListener('click', function () {
      b.disabled = true; b.textContent = 'Cargando…';
      loadPlacement().then(function (data) {
        APP.innerHTML = '';
        var mount = el('div');
        APP.appendChild(mount);
        var items = data.items.map(function (ex, i) { return { ex: ex, lang: 'en', i: i, label: 'Test de nivel' }; });
        w.PGDrill.run({
          mount: mount, items: items,
          doneMsg: 'Veinticinco de veinticinco.',
          onFinish: function (res) { showLevel(res); },
          onExit: function () { go('course', { c: 'en' }, true); }
        });
      }).catch(function (e) {
        b.disabled = false; b.textContent = 'Reintentar';
        say('No se pudo cargar el test: ' + e.message, 'warn');
      });
    });
  }

  function levelFor(score) {
    if (score <= 8) return { cefr: 'A2', week: 1, note: 'Base por consolidar: haz las 8 semanas en orden, sin saltarte nada.' };
    if (score <= 12) return { cefr: 'B1', week: 1, note: 'Empieza por la semana 1: sonido y ritmo te van a dar el mayor salto.' };
    if (score <= 16) return { cefr: 'B1+', week: 1, note: 'Semanas 1-3 rápido y luego céntrate en hombro/codo y papers.' };
    if (score <= 20) return { cefr: 'B2', week: 2, note: 'Salta el ritmo básico si quieres: tu cuello de botella es tiempos verbales y congresos.' };
    if (score <= 23) return { cefr: 'B2+', week: 4, note: 'Vete directo a inglés de hombro y codo, presentación de casos y papers.' };
    return { cefr: 'C1', week: 5, note: 'Lo tuyo es rendimiento bajo presión: casos, papers y Q&A de congreso.' };
  }

  function showLevel(res) {
    var lv = levelFor(res.ok);
    S.c.en.lvl = { score: res.ok, cefr: lv.cefr, week: lv.week, ts: Date.now() };
    markToday(); Store.saveNow();
    var c = el('div', { class: 'fade' });
    c.appendChild(el('div', { class: 'card center' }, [
      el('div', { class: 'muted', text: 'Nivel estimado' }),
      el('div', { style: 'margin:10px 0' }, el('span', { class: 'lvl-badge', text: lv.cefr })),
      el('div', { class: 'muted', text: res.ok + ' de 25 aciertos' })
    ]));
    c.appendChild(el('div', { class: 'card' }, [
      el('h2', { text: 'Por dónde empezar' }),
      el('p', { text: lv.note }),
      el('p', { class: 'muted', text: 'Sugerencia: semana ' + lv.week + ' (día ' + ((lv.week - 1) * 6 + 1) + ').' })
    ]));
    c.appendChild(el('button', { class: 'btn primary', type: 'button',
      onclick: function () { go('day', { c: 'en', d: (lv.week - 1) * 6 + 1, tab: 0 }); } },
      'Ir al día ' + ((lv.week - 1) * 6 + 1)));
    c.appendChild(el('button', { class: 'btn ghost', type: 'button', style: 'margin-top:10px',
      onclick: function () { go('course', { c: 'en' }); } }, 'Ver el programa completo'));
    APP.innerHTML = ''; APP.appendChild(c);
    w.scrollTo(0, 0);
  }

  /* =========================================================
     vista: datos
     ========================================================= */
  function vData() {
    chrome('Progreso y copia', 'Exportar, importar, tema', true, null);
    var c = el('div', { class: 'fade' });

    var s1 = courseStats('pt'), s2 = courseStats('en');
    c.appendChild(el('div', { class: 'card' }, [
      el('h2', { text: 'Estado' }),
      el('p', { class: 'muted', text: 'Portugués: ' + s1.done + '/48 días · ' + (s1.at ? s1.pct + '%' : '—') }),
      el('p', { class: 'muted', text: 'Inglés: ' + s2.done + '/48 días · ' + (s2.at ? s2.pct + '%' : '—') }),
      el('p', { class: 'muted', text: 'Racha: ' + streak() + ' · Cola de repaso: ' + S.srs.length }),
      el('p', { class: 'small', text: 'Guardado en: ' + storeLabels() })
    ]));

    // descarga completa para uso sin conexion
    var offCard = el('div', { class: 'card' });
    offCard.appendChild(el('h2', { text: 'Guardar todo para el hospital' }));
    offCard.appendChild(el('p', { class: 'muted', text: 'Descarga las 16 semanas de una vez para tenerlas sin conexión, aunque no las hayas abierto todavía. Son unos 380 KB.' }));
    var offBtn = el('button', { class: 'btn', type: 'button' }, 'Descargar todo (16 semanas)');
    if (FILE_MODE) {
      offBtn.disabled = true;
      offBtn.textContent = 'Ya lo tienes: estás leyendo desde el disco';
    }
    offBtn.addEventListener('click', function () {
      offBtn.disabled = true;
      var jobs = [];
      ['pt', 'en'].forEach(function (k) {
        for (var i = 1; i <= 8; i++) jobs.push(k + '-w' + i);
      });
      jobs.push('en-placement');
      var done = 0, failed = 0;
      var step = function () {
        offBtn.textContent = 'Descargando… ' + done + '/' + jobs.length;
      };
      step();
      jobs.reduce(function (chain, name) {
        return chain.then(function () {
          return fetch('data/' + name + '.json', { cache: 'reload' })
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
            .catch(function () { failed++; });
        }).then(function () { done++; step(); });
      }, Promise.resolve()).then(function () {
        offBtn.disabled = false;
        offBtn.textContent = failed ? 'Reintentar (' + failed + ' sin descargar)' : '✓ Todo guardado sin conexión';
        say(failed ? failed + ' archivo(s) no se pudieron descargar.' : 'Los 96 días están disponibles sin conexión.', failed ? 'warn' : 'ok');
      });
    });
    offCard.appendChild(offBtn);
    c.appendChild(offCard);

    // exportar
    var exCard = el('div', { class: 'card' });
    exCard.appendChild(el('h2', { text: 'Exportar progreso' }));
    exCard.appendChild(el('p', { class: 'muted', text: 'Copia este código y pégalo en el otro dispositivo.' }));
    var ta = el('textarea', { class: 'code', readonly: true });
    ta.value = Store.exportCode();
    exCard.appendChild(ta);
    exCard.appendChild(el('button', { class: 'btn primary', type: 'button', style: 'margin-top:10px', onclick: function () {
      var done = function () { say('Código copiado al portapapeles.', 'ok'); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(ta.value).then(done, fallback);
        } else fallback();
      } catch (e) { fallback(); }
      function fallback() {
        try { ta.removeAttribute('readonly'); ta.select(); document.execCommand('copy'); ta.setAttribute('readonly', ''); done(); }
        catch (e2) { say('Selecciona el texto y cópialo a mano.', 'warn'); }
      }
    } }, 'Copiar código'));
    c.appendChild(exCard);

    // importar
    var imCard = el('div', { class: 'card' });
    imCard.appendChild(el('h2', { text: 'Importar progreso' }));
    imCard.appendChild(el('p', { class: 'muted', text: 'Pega aquí el código del otro dispositivo. Sustituye el progreso actual.' }));
    var ta2 = el('textarea', { class: 'code', placeholder: 'PGC1:...' });
    imCard.appendChild(ta2);
    imCard.appendChild(el('button', { class: 'btn', type: 'button', style: 'margin-top:10px', onclick: function () {
      var v = ta2.value.trim();
      if (!v) return;
      if (!w.confirm('Esto reemplaza tu progreso actual en este dispositivo. ¿Seguir?')) return;
      if (Store.importCode(v)) { S = Store.state; say('Progreso importado.', 'ok'); go('home', {}, true); }
      else say('Ese código no es válido.', 'warn');
    } }, 'Importar'));
    c.appendChild(imCard);

    // tema
    var thCard = el('div', { class: 'card' });
    thCard.appendChild(el('h2', { text: 'Tema' }));
    var row = el('div', { class: 'btns' });
    [['auto', 'Sistema'], ['dark', 'Oscuro'], ['light', 'Claro']].forEach(function (t) {
      row.appendChild(el('button', { class: 'btn sm' + (S.theme === t[0] ? ' primary' : ''), type: 'button',
        onclick: function () { S.theme = t[0]; applyTheme(); Store.saveNow(); render(); } }, t[1]));
    });
    thCard.appendChild(row);
    c.appendChild(thCard);

    // borrar
    var dz = el('div', { class: 'card' });
    dz.appendChild(el('h2', { text: 'Borrar progreso' }));
    dz.appendChild(el('p', { class: 'muted', text: 'Irreversible. Exporta primero.' }));
    ['pt', 'en'].forEach(function (k) {
      dz.appendChild(el('button', { class: 'btn danger', type: 'button', style: 'margin-bottom:8px', onclick: function () {
        if (!w.confirm('¿Borrar TODO el progreso de ' + COURSES[k].name + '?')) return;
        var t = w.prompt('Escribe BORRAR para confirmar:');
        if (t !== 'BORRAR') { say('Cancelado.', 'ok'); return; }
        Store.resetCourse(k); S = Store.state; say('Progreso de ' + COURSES[k].name + ' borrado.', 'warn'); render();
      } }, 'Borrar ' + COURSES[k].name));
    });
    dz.appendChild(el('button', { class: 'btn danger', type: 'button', onclick: function () {
      if (!w.confirm('¿Borrar absolutamente todo?')) return;
      var t = w.prompt('Escribe BORRAR TODO para confirmar:');
      if (t !== 'BORRAR TODO') { say('Cancelado.', 'ok'); return; }
      Store.reset(); S = Store.state; say('Todo borrado.', 'warn'); go('home', {}, true);
    } }, 'Borrar todo'));
    c.appendChild(dz);

    APP.appendChild(c);
  }

  function storeLabels() {
    var st = Store.status, out = [];
    if (st.ls) out.push('localStorage');
    if (st.idb) out.push('IndexedDB');
    if (st.name) out.push('window.name');
    if (st.hash) out.push('URL');
    return out.length ? out.join(' + ') : 'solo memoria (¡frágil!)';
  }

  /* =========================================================
     avisos
     ========================================================= */
  var alertTimer = null;
  function syncTopHeight() {
    try {
      var h = document.getElementById('top').offsetHeight;
      if (h) document.documentElement.style.setProperty('--topH', h + 'px');
    } catch (e) {}
  }
  function showAlert(msg, kind, ms) {
    ALERT.textContent = msg;
    ALERT.className = kind || '';
    ALERT.hidden = false;
    syncTopHeight();
    if (alertTimer) clearTimeout(alertTimer);
    if (ms) alertTimer = setTimeout(function () { ALERT.hidden = true; syncTopHeight(); }, ms);
  }
  function say(msg, kind) { showAlert(msg, kind, 4200); }
  function stickyAlert(msg) { showAlert(msg, '', 0); }
  w.addEventListener('resize', syncTopHeight);
  w.addEventListener('orientationchange', function () { setTimeout(syncTopHeight, 250); });

  /* =========================================================
     tema
     ========================================================= */
  function applyTheme() {
    var t = S.theme || 'auto';
    if (t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  }

  /* =========================================================
     arranque
     ========================================================= */
  Store.onProblem(function () {
    stickyAlert('⚠ El navegador bloquea el almacenamiento. Trabajas en memoria: exporta tu progreso antes de cerrar.');
  });

  function shortcutCourse() {
    var m = /[#&]curso=(pt|en)/.exec(w.location.hash || '');
    return m ? m[1] : null;
  }

  Store.ready.then(function (recovered) {
    S = Store.state;
    applyTheme();
    syncTopHeight();   // en iPhone la cabecera crece con el area segura
    if (recovered) say('Progreso recuperado desde la copia interna.', 'ok');
    var sc = shortcutCourse() || S.cur;
    if (sc === 'en' && !S.c.en.lvl) go('placement', {}, true);
    else go(sc ? 'course' : 'home', sc ? { c: sc } : {}, true);
    if (sc) prefetch(sc, weekOf(nextDay(sc)));
  }).catch(function () {
    applyTheme();
    go('home', {}, true);
  });

  // service worker
  if ('serviceWorker' in navigator) {
    w.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  w.PGApp = { accents: accents, go: go, say: say, state: function () { return S; }, loadWeek: loadWeek };
})(window);
