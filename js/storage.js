/* storage.js — persistencia a prueba de balas.
   Orden de escritura: localStorage -> IndexedDB -> window.name -> hash de URL.
   Si todo falla, la app sigue en memoria y avisa con una barra visible. */
(function (w) {
  'use strict';

  var KEY = 'pgc.state.v1';
  var DBN = 'pgc', DBS = 'kv';
  var PFX = 'PGC1:';

  var status = { ls: false, idb: false, name: false, hash: false, mem: true, warned: false };
  var listeners = [];
  var saveTimer = null;
  var db = null;
  var idbSettled = false;   // ya sabemos si IndexedDB esta disponible o no
  var lastHash = 0;         // el navegador limita los cambios de historial seguidos
  var HASH_EVERY = 5000;

  function blank() {
    return {
      v: 1,
      cur: null,               // curso actual: 'pt' | 'en' | null
      theme: 'auto',
      c: {                     // progreso por curso
        pt: { d: {} },
        en: { d: {}, lvl: null }
      },
      srs: [],                 // repaso espaciado
      log: [],                 // fechas ISO (YYYY-MM-DD) con actividad
      upd: 0                   // marca de tiempo de la ultima escritura
    };
  }

  var state = blank();

  /* ---------- codificacion ---------- */
  function enc(obj) {
    try {
      var json = JSON.stringify(obj);
      var b64 = btoa(unescape(encodeURIComponent(json)));
      return PFX + b64;
    } catch (e) { return ''; }
  }
  function dec(code) {
    try {
      if (!code) return null;
      var s = String(code).trim();
      if (s.indexOf(PFX) === 0) s = s.slice(PFX.length);
      s = s.replace(/\s+/g, '');
      var json = decodeURIComponent(escape(atob(s)));
      var o = JSON.parse(json);
      if (!o || typeof o !== 'object' || !o.c) return null;
      return migrate(o);
    } catch (e) { return null; }
  }

  // Sustituye el contenido del MISMO objeto de estado en vez de crear otro:
  // asi nadie que guarde una referencia (la app, un closure) se queda con la copia vieja.
  function adopt(o) {
    Object.keys(state).forEach(function (k) { delete state[k]; });
    Object.keys(o).forEach(function (k) { state[k] = o[k]; });
    return state;
  }

  function migrate(o) {
    var base = blank();
    o.v = 1;
    o.c = o.c || {};
    o.c.pt = o.c.pt || { d: {} };
    o.c.en = o.c.en || { d: {}, lvl: null };
    o.c.pt.d = o.c.pt.d || {};
    o.c.en.d = o.c.en.d || {};
    if (!('lvl' in o.c.en)) o.c.en.lvl = null;
    o.srs = Array.isArray(o.srs) ? o.srs : [];
    o.log = Array.isArray(o.log) ? o.log : [];
    o.theme = o.theme || 'auto';
    o.upd = o.upd || 0;
    if (!('cur' in o)) o.cur = base.cur;
    return o;
  }

  /* ---------- lectores sincronos ---------- */
  function readLS() {
    try {
      var raw = w.localStorage.getItem(KEY);
      status.ls = true;
      return raw ? dec(raw) : null;
    } catch (e) { status.ls = false; return null; }
  }
  function readName() {
    try {
      if (w.name && w.name.indexOf(PFX) === 0) { status.name = true; return dec(w.name); }
      status.name = true;
    } catch (e) { status.name = false; }
    return null;
  }
  function readHash() {
    try {
      var m = /[#&]s=([^&]+)/.exec(w.location.hash || '');
      status.hash = true;
      return m ? dec(decodeURIComponent(m[1])) : null;
    } catch (e) { status.hash = false; return null; }
  }

  /* ---------- IndexedDB ---------- */
  function openDB() {
    return new Promise(function (res) {
      try {
        if (!w.indexedDB) { status.idb = false; return res(null); }
        var rq = w.indexedDB.open(DBN, 1);
        rq.onupgradeneeded = function () {
          try { rq.result.createObjectStore(DBS); } catch (e) {}
        };
        rq.onsuccess = function () { status.idb = true; db = rq.result; res(db); };
        rq.onerror = function () { status.idb = false; res(null); };
        rq.onblocked = function () { status.idb = false; res(null); };
        setTimeout(function () { if (!db) res(null); }, 2500);
      } catch (e) { status.idb = false; res(null); }
    });
  }
  function idbGet() {
    return new Promise(function (res) {
      if (!db) return res(null);
      try {
        var tx = db.transaction(DBS, 'readonly');
        var rq = tx.objectStore(DBS).get(KEY);
        rq.onsuccess = function () { res(rq.result ? dec(rq.result) : null); };
        rq.onerror = function () { res(null); };
      } catch (e) { res(null); }
    });
  }
  function idbPut(code) {
    try {
      if (!db) return;
      var tx = db.transaction(DBS, 'readwrite');
      tx.objectStore(DBS).put(code, KEY);
    } catch (e) { status.idb = false; }
  }

  /* ---------- escritura ---------- */
  function writeAll(force) {
    state.upd = Date.now();
    var code = enc(state);
    if (!code) { flagProblem(); return; }

    try { w.localStorage.setItem(KEY, code); status.ls = true; }
    catch (e) { status.ls = false; }

    try { idbPut(code); } catch (e) {}

    try { w.name = code; status.name = true; } catch (e) { status.name = false; }

    // El hash es red de seguridad, no el almacen principal: refrescarlo en cada
    // respuesta dispara el limitador de historial de Chrome. Lo espaciamos.
    try {
      var now = Date.now();
      if (force || now - lastHash > HASH_EVERY) {
        var base = (w.location.hash || '').replace(/[#&]?s=[^&]*/, '').replace(/^#/, '');
        var nh = '#' + (base ? base + '&' : '') + 's=' + encodeURIComponent(code);
        if (nh.length < 60000) {
          w.history.replaceState(w.history.state, '', w.location.pathname + w.location.search + nh);
          status.hash = true;
          lastHash = now;
        }
      }
    } catch (e) { status.hash = false; }

    // Solo localStorage e IndexedDB sobreviven al cierre del navegador.
    // window.name y el hash son red de seguridad de la misma pestana, no respaldo real.
    var durable = status.ls || status.idb;
    status.mem = !durable;
    if (!durable && idbSettled) flagProblem();
  }

  function flagProblem() {
    if (status.warned) return;
    status.warned = true;
    listeners.forEach(function (f) { try { f(status); } catch (e) {} });
  }

  function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveTimer = null; writeAll(false); }, 120);
  }
  function saveNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    writeAll(false);
  }
  // Al salir o al ocultar la pestana si volcamos el hash: es la ultima oportunidad.
  function saveOnLeave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    writeAll(true);
  }

  /* ---------- arranque ---------- */
  function boot() {
    var cands = [readLS(), readName(), readHash()].filter(Boolean);
    if (cands.length) {
      cands.sort(function (a, b) { return (b.upd || 0) - (a.upd || 0); });
      adopt(cands[0]);
    }
    return openDB().then(function (d) {
      idbSettled = true;
      status.mem = !(status.ls || status.idb);   // ya sabemos si hay almacen duradero
      if (status.mem) flagProblem();
      return idbGet();
    }).then(function (fromIdb) {
      if (fromIdb && (fromIdb.upd || 0) > (state.upd || 0)) {
        adopt(fromIdb);
        return true;   // hubo recuperacion desde IndexedDB
      }
      return false;
    }).catch(function () { return false; });
  }

  /* ---------- API ---------- */
  var Store = {
    state: state,
    status: status,
    ready: null,
    save: save,
    saveNow: saveNow,
    onProblem: function (f) { listeners.push(f); if (status.warned) f(status); },
    exportCode: function () { return enc(state); },
    importCode: function (code) {
      var o = dec(code);
      if (!o) return false;
      adopt(o); saveOnLeave(); return true;
    },
    reset: function () {
      adopt(blank());
      try { w.localStorage.removeItem(KEY); } catch (e) {}
      try { if (db) db.transaction(DBS, 'readwrite').objectStore(DBS)['delete'](KEY); } catch (e) {}
      try { w.name = ''; } catch (e) {}
      saveOnLeave();
    },
    resetCourse: function (course) {
      state.c[course] = course === 'en' ? { d: {}, lvl: null } : { d: {} };
      state.srs = state.srs.filter(function (r) { return r.c !== course; });
      saveNow();
    }
  };

  Store.ready = boot().then(function (recovered) {
    Store.state = state;
    return recovered;
  });

  // Guardado de seguridad al salir / al ocultar la pestana.
  w.addEventListener('pagehide', function () { try { saveOnLeave(); } catch (e) {} });
  w.addEventListener('beforeunload', function () { try { saveOnLeave(); } catch (e) {} });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { try { saveOnLeave(); } catch (e) {} }
  });

  w.PGStore = Store;
})(window);
