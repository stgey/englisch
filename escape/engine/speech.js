/* Escape-room engine – text to speech for listening puzzles.
   Uses the browser's own voices; prefers a British voice (en-GB). */
(function () {
  'use strict';
  var ER = window.ER = window.ER || {};
  var synth = window.speechSynthesis || null;
  var PREFERRED = ['daniel', 'serena', 'kate', 'arthur', 'martha', 'oliver', 'google uk english', 'libby', 'ryan', 'sonia', 'hazel', 'george'];

  function voices() { try { return synth ? synth.getVoices() : []; } catch (e) { return []; } }

  function waitForVoices(ms) {
    return new Promise(function (res) {
      if (!synth) return res([]);
      var v = voices();
      if (v.length) return res(v);
      var done = false;
      function finish() { if (done) return; done = true; res(voices()); }
      try { synth.addEventListener('voiceschanged', finish, { once: true }); } catch (e) { }
      setTimeout(finish, ms || 1500);
    });
  }

  function pick(list, lang) {
    lang = (lang || 'en-GB').toLowerCase().replace('_', '-');
    var norm = function (v) { return (v.lang || '').toLowerCase().replace('_', '-'); };
    var exact = list.filter(function (v) { return norm(v) === lang; });
    var en = list.filter(function (v) { return norm(v).indexOf('en') === 0; });
    var pool = exact.length ? exact : en;
    if (!pool.length) return null;
    for (var i = 0; i < PREFERRED.length; i++) {
      for (var j = 0; j < pool.length; j++) if (pool[j].name.toLowerCase().indexOf(PREFERRED[i]) >= 0) return pool[j];
    }
    var local = pool.filter(function (v) { return v.localService; });
    return local[0] || pool[0];
  }

  // short pieces are more reliable than one long utterance (Chrome stops long ones)
  function chunks(text) {
    return String(text).replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*["')]*\s*/g) || [text];
  }

  var current = 0;

  ER.speech = {
    // resolves to a voice or null (null = no speech possible → show the text instead)
    ready: function (lang) {
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return Promise.resolve(null);
      return waitForVoices(1800).then(function (list) { return pick(list, lang); });
    },
    speak: function (text, opts) {
      opts = opts || {};
      if (!synth) return Promise.resolve(false);
      var my = ++current;
      synth.cancel();
      var voice = opts.voice || null, parts = chunks(text);
      return new Promise(function (resolve) {
        var i = 0;
        function next() {
          if (my !== current) return resolve(false);
          if (i >= parts.length) { if (opts.onEnd) opts.onEnd(); return resolve(true); }
          var u = new SpeechSynthesisUtterance(parts[i++]);
          if (voice) u.voice = voice;
          u.lang = voice ? voice.lang : (opts.lang || 'en-GB');
          u.rate = opts.rate || 0.9;
          u.pitch = 1;
          u.onend = next;
          u.onerror = function () { if (opts.onEnd) opts.onEnd(); resolve(false); };
          synth.speak(u);
        }
        next();
      });
    },
    stop: function () { current++; if (synth) synth.cancel(); }
  };
})();
