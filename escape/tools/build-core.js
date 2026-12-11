/* Turns a room source (answers in plain text) into a room.json for the game (answers only as hashes).
   Used by build-room.html. Needs ../engine/hash.js. */
(function (g) {
  'use strict';
  var LV = ['explorer', 'expert'];
  function isLevelObj(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
    var k = Object.keys(v);
    return k.length > 0 && k.every(function (x) { return LV.indexOf(x) >= 0; });
  }
  function perLevel(v, fn) {
    if (!isLevelObj(v)) return fn(v, null);
    var o = {};
    Object.keys(v).forEach(function (l) { o[l] = fn(v[l], l); });
    return o;
  }
  function split(v, field) { // {explorer:{a,b}} -> {explorer:a}
    if (!isLevelObj(v)) return v[field];
    var o = {}; Object.keys(v).forEach(function (l) { o[l] = v[l][field]; }); return o;
  }

  function buildRoom(src) {
    var H = g.ERHash, errors = [], warnings = [];
    var room = JSON.parse(JSON.stringify(src));
    if (!room.id || !/^[a-z0-9_-]+$/i.test(room.id)) errors.push('"id" fehlt oder enthält Sonderzeichen.');
    if (!Array.isArray(room.locations) || !room.locations.length) errors.push('"locations" fehlt.');
    var ids = {};
    (room.locations || []).forEach(function (loc, li) {
      var where = 'Ort ' + (li + 1) + ' (' + (loc.name || loc.id) + ')';
      if (!loc.mapPos) warnings.push(where + ': "mapPos" fehlt.');
      (loc.steps || []).forEach(function (st) {
        if (st.reward) {
          if (st.reward.codePart != null) st.reward.codePart = H.hide(String(st.reward.codePart));
          if (st.reward.detail != null) st.reward.detail = perLevel(st.reward.detail, function (d) { return H.hide(d); });
        }
        if (!st.puzzle) return;
        var p = st.puzzle;
        if (!p.id) { errors.push(where + ': ein Rätsel hat keine "id".'); return; }
        if (ids[p.id]) errors.push('Rätsel-id doppelt: ' + p.id);
        ids[p.id] = 1;
        try { buildPuzzle(p, room.id + ':' + p.id, where + ' / ' + p.id, warnings); }
        catch (e) { errors.push(where + ' / ' + p.id + ': ' + e.message); }
      });
    });
    room.format = room.format || 1;
    room.built = new Date().toISOString();
    return { room: room, errors: errors, warnings: warnings };
  }

  function buildPuzzle(p, salt, where, warnings) {
    var H = g.ERHash;
    var h = function (k, v) { return H.h(salt + ':' + k, v); };
    if (p.hints) p.hints = perLevel(p.hints, function (arr) { return arr.map(function (x) { return H.hide(x); }); });
    if (p.script) p.script = perLevel(p.script, function (s) { return H.hide(s); });
    if (p.levels && !p.hints) warnings.push(where + ': keine Hinweise.');
    switch (p.type) {
      case 'multiple-choice': case 'reading': case 'listening':
        p.questions = perLevel(p.questions, function (qs) {
          if (!Array.isArray(qs)) throw new Error('"questions" fehlt.');
          return qs.map(function (q, i) {
            if (q.options) {
              var ans = typeof q.answer === 'number' ? q.options[q.answer] : q.answer;
              if (q.options.indexOf(ans) < 0) throw new Error('Frage ' + (i + 1) + ': "answer" ist keine der Optionen.');
              q.check = h('q' + i, ans);
            } else {
              if (!q.answers || !q.answers.length) throw new Error('Frage ' + (i + 1) + ': "answers" fehlt.');
              q.check = [].concat(q.answers).map(function (a) { return h('q' + i, a); });
            }
            delete q.answer; delete q.answers;
            return q;
          });
        });
        break;
      case 'gap-fill':
        p.gaps = perLevel(p.gaps, function (gaps, lvl) {
          var text = JSON.stringify(lvl && isLevelObj(p.lines || p.text) ? (p.lines || p.text)[lvl] : (p.lines || p.text));
          var o = {};
          Object.keys(gaps).forEach(function (k) {
            if (text.indexOf('{' + k + '}') < 0) throw new Error('Lücke {' + k + '} steht nicht im Text.');
            o[k] = [].concat(gaps[k]).map(function (v) { return h('g' + k, v); });
          });
          (text.match(/\{\d+\}/g) || []).forEach(function (m) { if (!gaps[m.slice(1, -1)]) throw new Error('Lücke ' + m + ' hat keine Lösung.'); });
          return o;
        });
        break;
      case 'matching':
        var m = perLevel(p.pairs, function (pairs) {
          if (!Array.isArray(pairs) || !pairs.length) throw new Error('"pairs" fehlt.');
          return {
            left: pairs.map(function (x) { return x[0]; }),
            right: pairs.map(function (x) { return x[1]; }).slice().sort(),
            pairs: pairs.map(function (x) { return h('m', x[0] + '=>' + x[1]); })
          };
        });
        p.left = split(m, 'left'); p.right = split(m, 'right'); p.pairs = split(m, 'pairs');
        break;
      case 'ordering':
        var o = perLevel(p.order, function (order) {
          if (!Array.isArray(order) || order.length < 2) throw new Error('"order" fehlt.');
          return { items: order.slice().sort(), check: order.map(function (x, i) { return h('o' + i, x); }) };
        });
        p.items = split(o, 'items'); p.check = split(o, 'check'); delete p.order;
        break;
      case 'code-lock':
        p.check = perLevel(p.answer, function (a) {
          a = String(a);
          if (p.length && a.length !== p.length) throw new Error('Code hat nicht ' + p.length + ' Zeichen.');
          if (p.kind === 'letters' ? !/^[A-Za-z]+$/.test(a) : !/^[0-9]+$/.test(a)) throw new Error('Code passt nicht zu "kind".');
          return h('c', a);
        });
        delete p.answer;
        break;
      case 'hotspot':
        p.check = perLevel(p.answer, function (a) {
          if (!(p.targets || []).some(function (t) { return t.id === a; })) throw new Error('"answer" ist kein Ziel.');
          return h('t', a);
        });
        delete p.answer;
        break;
      default:
        throw new Error('Unbekannter Rätseltyp: ' + p.type);
    }
  }

  g.ERBuild = { buildRoom: buildRoom, isLevelObj: isLevelObj };
})(typeof window !== 'undefined' ? window : globalThis);
