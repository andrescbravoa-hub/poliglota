/* drill.js — motor de correccion + sesion de ejercicios. */
(function (w) {
  'use strict';

  /* ---------- helpers DOM ---------- */
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    if (props) for (var k in props) {
      if (k === 'class') n.className = props[k];
      else if (k === 'html') n.innerHTML = props[k];
      else if (k === 'text') n.textContent = props[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), props[k]);
      else if (props[k] === true) n.setAttribute(k, '');
      else if (props[k] !== false && props[k] != null) n.setAttribute(k, props[k]);
    }
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- normalizacion ---------- */
  var DIACRITICS = new RegExp(String.fromCharCode(91,768,45,879,93), 'g');
  var CURLY = new RegExp(String.fromCharCode(91,8216,8217,8220,8221,93), 'g');
  function normalize(s) {
    var t = String(s == null ? '' : s);
    if (t.normalize) t = t.normalize('NFD').replace(DIACRITICS, '');
    return t.toLowerCase()
      .replace(CURLY, "'")
      .replace(/[^a-z0-9'\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* ---------- distancia de Levenshtein ---------- */
  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    var prev = new Array(n + 1), cur = new Array(n + 1), i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      var ca = a.charCodeAt(i - 1);
      for (j = 1; j <= n; j++) {
        var cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        var v = prev[j] + 1;
        if (cur[j - 1] + 1 < v) v = cur[j - 1] + 1;
        if (prev[j - 1] + cost < v) v = prev[j - 1] + cost;
        cur[j] = v;
      }
      var t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }

  /* ---------- correccion de respuesta escrita ---------- */
  function grade(userRaw, accepted) {
    var list = (accepted || []).map(String);
    var u = normalize(userRaw);
    if (!u) return { verdict: 'bad', best: list[0] || '', dist: 99, marked: '' };

    var bestI = 0, bestD = Infinity;
    for (var i = 0; i < list.length; i++) {
      var d = lev(u, normalize(list[i]));
      if (d < bestD) { bestD = d; bestI = i; }
      if (d === 0) break;
    }
    var best = list[bestI] || '';
    if (bestD === 0) return { verdict: 'good', best: best, dist: 0, marked: '' };

    var target = normalize(best);
    var tol = Math.max(1, Math.min(3, Math.round(target.length * 0.12)));
    var verdict = bestD <= tol ? 'near' : 'bad';
    return { verdict: verdict, best: best, dist: bestD, marked: markWords(userRaw, best) };
  }

  // Subraya en la respuesta del usuario las palabras que no estan en la solucion.
  function markWords(userRaw, best) {
    var good = {};
    normalize(best).split(' ').forEach(function (t) { if (t) good[t] = (good[t] || 0) + 1; });
    var words = String(userRaw).split(/(\s+)/);
    var used = {};
    return words.map(function (tk) {
      if (/^\s+$/.test(tk) || !tk) return esc(tk);
      var n = normalize(tk);
      if (!n) return esc(tk);
      used[n] = (used[n] || 0) + 1;
      if (good[n] && used[n] <= good[n]) return esc(tk);
      return '<mark>' + esc(tk) + '</mark>';
    }).join('');
  }

  /* ---------- textos ---------- */
  var PROMPT = {
    mc: 'Elige la opción correcta',
    fix: 'Corrige la frase',
    tr: { pt: 'Traduce al portugués', en: 'Traduce al inglés' },
    listen: 'Escucha y escribe lo que oyes'
  };
  var TYPE_LABEL = { mc: 'Opción múltiple', fix: 'Corregir', tr: 'Traducir', listen: 'Dictado' };

  function promptFor(ex, lang) {
    if (ex.t === 'tr') return PROMPT.tr[lang] || PROMPT.tr.pt;
    return PROMPT[ex.t] || '';
  }

  function qHtml(q) {
    return esc(q).replace(/_{2,}/g, '<span class="blank">____</span>');
  }

  /* ---------- sesion ---------- */
  /* opts: { items:[{ex,lang,id,label}], mount, onAnswer(item,ok,idx), onFinish(res), onExit() } */
  function run(opts) {
    var items = opts.items.slice();
    var mount = opts.mount;
    var idx = 0;
    var results = [];   // {item, ok, given}

    function paint() {
      mount.innerHTML = '';
      if (idx >= items.length) return summary();
      var item = items[idx], ex = item.ex, lang = item.lang;
      var answered = false;

      var wrap = el('div', { class: 'fade' });

      // barra de avance
      var bar = el('div', { class: 'bar' }, el('i', { style: 'width:' + Math.round(idx / items.length * 100) + '%' }));
      wrap.appendChild(el('div', { class: 'progline' }, [
        el('span', { text: (idx + 1) + '/' + items.length }), bar,
        el('span', { text: results.filter(function (r) { return r.ok; }).length + ' ok' })
      ]));

      var box = el('div', { class: 'qbox' });
      box.appendChild(el('div', { class: 'qtag' }, [
        el('span', { text: TYPE_LABEL[ex.t] || '' }),
        el('span', { text: item.label || '' })
      ]));
      box.appendChild(el('p', { class: 'muted', text: promptFor(ex, lang) }));

      var fb = el('div');
      var canHear = w.PGAudio && w.PGAudio.has(lang);

      if (ex.t === 'listen') {
        var phrase = (ex.a && ex.a[0]) || ex.q || '';
        if (canHear) {
          var playBtn = el('button', {
            class: 'say big', type: 'button',
            onclick: function () { w.PGAudio.say(phrase, lang); }
          }, '▶  Escuchar');
          box.appendChild(playBtn);
          box.appendChild(el('div', { class: 'small center', style: 'margin:8px 0' }, 'Toca de nuevo para repetir'));
          setTimeout(function () { w.PGAudio.say(phrase, lang); }, 320);
        } else {
          box.appendChild(el('p', { class: 'q', html: qHtml(phrase) }));
          box.appendChild(el('div', { class: 'small' }, 'Sin voz disponible en este navegador: copia la frase exactamente, con acentos.'));
        }
      } else {
        box.appendChild(el('p', { class: 'q', html: qHtml(ex.q) }));
      }

      if (ex.t === 'mc') {
        var opts2 = ex.opts || [];
        var btns = [];
        opts2.forEach(function (o, i) {
          var b = el('button', {
            class: 'opt', type: 'button',
            onclick: function () {
              if (answered) return;
              answered = true;
              var ok = i === ex.a;
              btns.forEach(function (bb, bi) {
                if (bi === ex.a) bb.className = 'opt good';
                else if (bi === i) bb.className = 'opt bad';
                bb.disabled = true;
              });
              finish(ok, opts2[i], opts2[ex.a]);
            }
          }, String(o));
          btns.push(b); box.appendChild(b);
        });
      } else {
        var input = el('input', { class: 'ans', type: 'text', autocomplete: 'off',
          autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false',
          placeholder: 'Escribe aquí...', enterkeyhint: 'go' });
        box.appendChild(input);
        var check = el('button', { class: 'btn primary', type: 'button', style: 'margin-top:10px' }, 'Comprobar');
        box.appendChild(check);

        var submit = function () {
          if (answered) return;
          var val = input.value;
          if (!val.trim()) { input.focus(); return; }
          answered = true;
          input.disabled = true; check.disabled = true;
          var g = grade(val, ex.a || []);
          finish(g.verdict === 'good', val, g.best, g);
        };
        check.addEventListener('click', submit);
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
        setTimeout(function () {
          try { input.focus({ preventScroll: true }); } catch (e2) { }
          if (w.PGApp && w.PGApp.accents) w.PGApp.accents(lang, input);
        }, 60);
      }

      box.appendChild(fb);
      wrap.appendChild(box);
      mount.appendChild(wrap);
      w.scrollTo(0, 0);

      function finish(ok, given, solution, g) {
        results.push({ item: item, ok: ok, given: given, sol: solution });
        if (opts.onAnswer) opts.onAnswer(item, ok, idx);
        if (w.PGApp && w.PGApp.accents) w.PGApp.accents(null);

        var cls = ok ? 'good' : (g && g.verdict === 'near' ? 'near' : 'bad');
        var verdict = ok ? '✓ Correcto' : (cls === 'near' ? '≈ Casi — revisa la ortografía' : '✗ No');
        var f = el('div', { class: 'fb ' + cls });
        f.appendChild(el('b', { class: 'verdict', text: verdict }));
        if (!ok && g && g.marked) f.appendChild(el('div', { class: 'small', html: 'Escribiste: ' + g.marked }));
        var solRow = el('div', { class: 'row', style: 'margin-top:4px' });
        solRow.appendChild(el('div', { class: 'sol grow', text: solution }));
        if (canHear && solution) {
          solRow.appendChild(el('button', { class: 'say', type: 'button', 'aria-label': 'Escuchar',
            onclick: function () { w.PGAudio.say(solution, lang); } }, '🔊'));
        }
        f.appendChild(solRow);
        if (ex.why) f.appendChild(el('div', { class: 'why', text: ex.why }));
        fb.appendChild(f);

        var next = el('button', { class: 'btn primary', style: 'margin-top:12px', type: 'button',
          onclick: function () { idx++; paint(); } },
          idx + 1 >= items.length ? 'Ver resumen' : 'Siguiente');
        fb.appendChild(next);
        setTimeout(function () { try { next.focus({ preventScroll: true }); } catch (e3) {} }, 40);
      }
    }

    function summary() {
      if (w.PGApp && w.PGApp.accents) w.PGApp.accents(null);
      var ok = results.filter(function (r) { return r.ok; }).length;
      var pct = results.length ? Math.round(ok / results.length * 100) : 0;
      var fails = results.filter(function (r) { return !r.ok; });

      var c = el('div', { class: 'fade' });
      var top = el('div', { class: 'card center' });
      top.appendChild(el('div', { class: 'muted', text: 'Resultado' }));
      top.appendChild(el('div', { class: 'res-score', text: pct + '%' }));
      top.appendChild(el('div', { class: 'muted', text: ok + ' de ' + results.length + ' correctas' }));
      c.appendChild(top);

      if (fails.length) {
        var fc = el('div', { class: 'card' });
        fc.appendChild(el('h2', { text: 'Lo que fallaste (' + fails.length + ')' }));
        fails.forEach(function (r) {
          var m = el('div', { class: 'miss' });
          m.appendChild(el('div', { class: 'mq', text: r.item.ex.t === 'listen' ? 'Dictado' : r.item.ex.q }));
          m.appendChild(el('div', { class: 'ma', text: r.sol }));
          if (r.item.ex.why) m.appendChild(el('div', { class: 'small', text: r.item.ex.why }));
          fc.appendChild(m);
        });
        c.appendChild(fc);
        c.appendChild(el('button', { class: 'btn primary', type: 'button', style: 'margin-bottom:10px',
          onclick: function () { items = fails.map(function (r) { return r.item; }); idx = 0; results = []; paint(); } },
          'Repetir los fallados'));
      } else {
        c.appendChild(el('div', { class: 'card center' }, el('div', { text: opts.doneMsg || 'Sin fallos.' })));
      }

      c.appendChild(el('button', { class: 'btn', type: 'button',
        onclick: function () { if (opts.onExit) opts.onExit(); } }, 'Volver'));

      mount.innerHTML = '';
      mount.appendChild(c);
      w.scrollTo(0, 0);
      if (opts.onFinish) opts.onFinish({ ok: ok, total: results.length, fails: fails });
    }

    paint();
  }

  w.PGDrill = { el: el, esc: esc, normalize: normalize, lev: lev, grade: grade, run: run, qHtml: qHtml };
})(window);
