/* audio.js — Web Speech API. Voz pt-BR para portugues, en-US para ingles.
   Si el navegador no tiene voz para ese idioma, avisamos y la UI oculta el boton. */
(function (w) {
  'use strict';

  var synth = w.speechSynthesis || null;
  var voices = [];
  var picked = { pt: undefined, en: undefined };   // undefined = sin resolver
  var resolveReady;
  var ready = new Promise(function (r) { resolveReady = r; });
  var settled = false;

  var WANT = {
    pt: ['pt-br', 'pt_br', 'pt'],
    en: ['en-us', 'en_us', 'en-gb', 'en']
  };

  function norm(s) { return String(s || '').toLowerCase().replace('_', '-'); }

  function choose(code) {
    var want = WANT[code];
    for (var i = 0; i < want.length; i++) {
      var pref = want[i];
      // 1) coincidencia exacta de idioma+region
      for (var j = 0; j < voices.length; j++) {
        if (norm(voices[j].lang) === pref) return voices[j];
      }
      // 2) coincidencia por prefijo
      for (var k = 0; k < voices.length; k++) {
        if (norm(voices[k].lang).indexOf(pref) === 0) return voices[k];
      }
    }
    return null;
  }

  function refresh() {
    if (!synth) return;
    try { voices = synth.getVoices() || []; } catch (e) { voices = []; }
    if (!voices.length) return;
    picked.pt = choose('pt');
    picked.en = choose('en');
    if (!settled) { settled = true; resolveReady(Api); }
  }

  if (synth) {
    refresh();
    try { synth.addEventListener('voiceschanged', refresh); } catch (e) { synth.onvoiceschanged = refresh; }
    // Algunos navegadores moviles devuelven la lista vacia hasta el primer uso:
    // tras 1,2 s damos por buena la sintesis aunque no podamos enumerar voces.
    setTimeout(function () {
      refresh();
      if (!settled) { settled = true; resolveReady(Api); }
    }, 1200);
  } else {
    settled = true;
    setTimeout(function () { resolveReady(Api); }, 0);
  }

  function has(code) {
    if (!synth) return false;
    if (!voices.length) return true;          // lista no enumerable: intentamos igual
    return !!picked[code];
  }

  function say(text, code, rate) {
    if (!synth || !text) return false;
    try {
      synth.cancel();
      var u = new w.SpeechSynthesisUtterance(String(text));
      var v = picked[code];
      if (v) { u.voice = v; u.lang = v.lang; }
      else { u.lang = code === 'pt' ? 'pt-BR' : 'en-US'; }
      u.rate = rate || 0.94;
      u.pitch = 1;
      synth.speak(u);
      return true;
    } catch (e) { return false; }
  }

  function stop() { try { if (synth) synth.cancel(); } catch (e) {} }

  var Api = { has: has, say: say, stop: stop, ready: ready, supported: !!synth };
  w.PGAudio = Api;
})(window);
