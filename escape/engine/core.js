/* Escape-room engine – game flow: load room, start, map → places → steps, hints, stopwatch, finale. */
(function () {
  'use strict';
  var ER = window.ER = window.ER || {};
  ER.puzzles = ER.puzzles || {};
  var S = ER.state = { inventory: [], done: {}, unlocked: 0, hintsOpened: {}, penalty: 0, hintCount: 0 };
  var flowToken = 0, tickTimer = null;

  /* text for the chosen level: "x" or { "explorer": "x", "expert": "y" } */
  function isLevelObj(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
    var k = Object.keys(v);
    return k.length > 0 && k.every(function (x) { return x === 'explorer' || x === 'expert'; });
  }
  ER.isLevelObj = isLevelObj;
  ER.L = function (v) { return isLevelObj(v) ? v[S.level] : v; };
  ER.levelOk = function (o) { return !o || !o.levels || o.levels.indexOf(S.level) >= 0; };
  // a step counts for this level if the step itself and its puzzle allow it
  ER.stepOk = function (st) { return ER.levelOk(st) && ER.levelOk(st.puzzle); };
  ER.asset = function (f) {
    if (!f) return '';
    return /^(https?:|\/|data:|blob:)/.test(f) ? f : 'rooms/' + S.room.id + '/assets/' + f;
  };
  ER.hintSenderName = function () { var c = (S.room.characters || {})[S.room.hintSender]; return c ? c.name : 'a friend'; };
  ER.penaltyMinutes = function () { return Math.round((S.room.hintPenaltySeconds || 60) / 6) / 10; };

  /* ---------- loading ---------- */
  function loadTheme(name) {
    ER.themePath = 'themes/' + name + '/';
    return new Promise(function (res) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = ER.themePath + 'theme.css';
      link.onload = res; link.onerror = res;
      document.head.appendChild(link);
      setTimeout(res, 3000);
    });
  }

  function preload(room) {
    var files = {};
    (function walk(v) {
      if (typeof v === 'string') { if (/\.(webp|png|jpe?g|gif|svg)$/i.test(v)) files[v] = 1; }
      else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { walk(v[k]); });
    })(room);
    Object.keys(files).forEach(function (f) { var i = new Image(); i.src = ER.asset(f); });
  }

  function boot() {
    var id = new URLSearchParams(location.search).get('room');
    if (!id || !/^[a-z0-9_-]+$/i.test(id)) return ER.ui.fatal(ER.ui.t('noRoom'));
    if (location.protocol === 'file:') return ER.ui.fatal('Bitte über einen Webserver öffnen (siehe README.md): python3 -m http.server');
    fetch('rooms/' + id + '/room.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (room) {
        if (!room.built) return ER.ui.fatal(ER.ui.t('notBuilt'));
        room.id = room.id || id;
        S.room = room;
        document.title = room.title;
        document.documentElement.lang = room.lang || 'en';
        return loadTheme(room.theme || 'fairytale').then(function () {
          ER.ui.startScreen(room);
          preload(room);
        });
      })
      .catch(function (e) { console.error(e); ER.ui.fatal(ER.ui.t('roomMissing')); });
  }

  /* ---------- stopwatch ---------- */
  function playSeconds() { return ((S.tEnd || Date.now()) - S.t0) / 1000; }
  function tick() { ER.ui.updateClock(playSeconds(), S.penalty); }

  /* ---------- flow ---------- */
  function start(team, level) {
    S.team = team; S.level = level; S.t0 = Date.now(); S.tEnd = null;
    S.penalty = 0; S.hintCount = 0; S.inventory = []; S.done = {}; S.unlocked = 0; S.hintsOpened = {};
    S.started = true; S.finished = false;
    ER.ui.init();
    ER.ui.buildTopbar();
    clearInterval(tickTimer); tickTimer = setInterval(tick, 1000); tick();
    var intro = S.room.intro || {};
    var my = ++flowToken;
    ER.ui.dialogue({ background: intro.background || (S.room.start || {}).background, lines: intro.lines || [] }).then(function () {
      if (my === flowToken) mapLoop();
    });
  }

  function mapLoop(justUnlocked) {
    var my = flowToken;
    ER.ui.map(justUnlocked).then(function (i) { if (my === flowToken) playLocation(i); });
  }

  function playLocation(i) {
    var my = ++flowToken;
    var loc = S.room.locations[i];
    S.current = i;
    var steps = (loc.steps || []).filter(ER.stepOk);
    var total = steps.filter(function (s) { return s.puzzle; }).length, n = 0, k = 0;
    function next() {
      if (my !== flowToken) return;
      if (k >= steps.length) return locationDone(i);
      var st = steps[k++], p;
      if (st.scene) p = ER.ui.dialogue({ background: st.background || loc.background, lines: st.scene });
      else if (st.puzzle) p = runPuzzle(loc, st.puzzle, ++n, total);
      else if (st.reward) p = ER.ui.reward(st.reward);
      else p = Promise.resolve();
      p.then(next);
    }
    next();
  }

  function locationDone(i) {
    S.done[i] = true;
    if (i === S.room.locations.length - 1) return finish();
    S.unlocked = i + 1;
    mapLoop(i + 1);
  }

  function runPuzzle(loc, p, n, m) {
    return new Promise(function (resolve) {
      var frame = ER.ui.puzzleFrame(loc, p, n, m);
      var R = ER.puzzles[p.type];
      var key = loc.id + '/' + p.id;
      var hints = ER.L(p.hints) || [];
      var hintListeners = [];
      var finished = false;
      var salt = S.room.id + ':' + p.id;
      var api = {
        puzzle: p, level: S.level, L: ER.L, md: ER.ui.md, el: ER.ui.el, icon: ER.ui.icon, t: ER.ui.t, asset: ER.asset,
        card: frame.card,
        hash: function (k, v) { return ERHash.h(salt + ':' + k, v); },
        match: function (k, v, h) { return v != null && String(v).trim() !== '' && ERHash.h(salt + ':' + k, v) === h; },
        matchAny: function (k, v, hs) {
          if (v == null || String(v).trim() === '') return false;
          var hv = ERHash.h(salt + ':' + k, v);
          return [].concat(hs || []).indexOf(hv) >= 0;
        },
        action: function (label, fn, opts) {
          opts = opts || {};
          var b = ER.ui.el('button', { type: 'button', class: 'btn ' + (opts.secondary ? 'secondary' : 'primary') + (opts.cls ? ' ' + opts.cls : '') }, [opts.icon ? ER.ui.icon(opts.icon, 'small') : null, label]);
          b.addEventListener('click', function () { if (!finished) fn(b); });
          frame.actions.appendChild(b);
          return b;
        },
        wrong: function (msg, node) {
          ER.sound.play('wrong');
          ER.ui.toast(msg || ER.ui.t('wrong'), 'bad');
          ER.ui.shake(node || frame.card);
        },
        info: function (msg) { ER.ui.toast(msg, 'info'); },
        solved: function (delay, silent) {
          if (finished) return;
          finished = true;
          if (!silent) ER.sound.play('right');
          ER.ui.toast(ER.ui.t('right'), 'good');
          frame.card.classList.add('solved');
          frame.actions.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
          setTimeout(resolve, delay == null ? 1100 : delay);
        },
        onHint: function (fn) { hintListeners.push(fn); },
        hintsOpened: function () { return S.hintsOpened[key] || 0; },
        hintCount: hints.length
      };
      frame.hintBtn.hidden = !hints.length;
      frame.hintBtn.addEventListener('click', function () {
        ER.sound.play('click');
        ER.ui.hintPanel(hints, api.hintsOpened, function () {
          S.hintsOpened[key] = api.hintsOpened() + 1;
          S.hintCount++;
          S.penalty += S.room.hintPenaltySeconds || 60;
          tick();
          hintListeners.forEach(function (fn) { fn(S.hintsOpened[key]); });
        });
      });
      if (!R) {
        frame.body.textContent = 'Unknown puzzle type: ' + p.type;
        api.action('Skip', function () { api.solved(0, true); });
        return;
      }
      R.render(frame.body, p, api);
    });
  }

  function finish() {
    S.tEnd = Date.now(); S.finished = true;
    tick(); clearInterval(tickTimer);
    var f = S.room.finale || {};
    var my = flowToken;
    var gate = f.gate ? ER.ui.gate(f.gate) : Promise.resolve();
    gate.then(function () {
      return ER.ui.dialogue({ background: f.background, lines: f.lines || [] });
    }).then(function () {
      if (my !== flowToken) return;
      ER.ui.certificate({
        play: playSeconds(), penalty: S.penalty, hints: S.hintCount,
        date: new Date().toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      });
    });
  }

  /* ---------- teacher mode: jump to any place ---------- */
  function teacher() {
    if (!S.started) return;
    ER.ui.teacher(function (i) {
      S.done = {}; S.inventory = [];
      for (var j = 0; j < i; j++) {
        S.done[j] = true;
        (S.room.locations[j].steps || []).filter(ER.stepOk).forEach(function (st) { if (st.reward) S.inventory.push(st.reward); });
      }
      S.unlocked = i;
      if (S.finished) { S.finished = false; S.tEnd = null; clearInterval(tickTimer); tickTimer = setInterval(tick, 1000); }
      ER.ui.updateBag();
      playLocation(i);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.shiftKey && (e.key === 'T' || e.key === 't')) { e.preventDefault(); teacher(); }
  });

  /* warn before closing or reloading during a game (progress is not saved) */
  window.addEventListener('beforeunload', function (e) {
    if (S.started && !S.finished) { e.preventDefault(); e.returnValue = ER.ui.t('leave'); return e.returnValue; }
  });

  ER.core = { boot: boot, start: start, openMap: function () { return ER.ui.mapOverlay(); }, teacher: teacher, playLocation: playLocation };
  document.addEventListener('DOMContentLoaded', boot);
})();
