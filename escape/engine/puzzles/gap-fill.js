/* Puzzle type "gap-fill": text with gaps {1}, {2} … to type into (case and outer spaces do not matter).
   Fields: text or lines[], gaps{ "1": [hash, …] } (several right answers possible), wordBox[] (optional),
   widths{ "1": 12 } (optional, size of the gap in letters). With a word box, tap a word to put it into the gap. */
(function () {
  'use strict';
  ER.puzzles['gap-fill'] = {
    render: function (body, p, api) {
      var gaps = api.L(p.gaps) || {}, widths = p.widths || {}, inputs = {}, focused = null;
      function build(str) {
        var frag = document.createDocumentFragment();
        String(api.L(str)).split(/(\{\d+\})/).forEach(function (part) {
          var m = /^\{(\d+)\}$/.exec(part);
          if (!m) { var s = document.createElement('span'); s.innerHTML = api.md(part); frag.appendChild(s); return; }
          var id = m[1];
          var inp = api.el('input', { type: 'text', class: 'gap', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Gap ' + id, 'data-gap': id });
          inp.style.width = ((widths[id] || 8) + 1) + 'ch';
          inp.addEventListener('focus', function () { focused = inp; });
          inp.addEventListener('input', function () { inp.classList.remove('wrong'); });
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } });
          inputs[id] = inp;
          frag.appendChild(inp);
        });
        return frag;
      }
      var lines = api.L(p.lines);
      var textBox = api.el('div', { class: 'gap-text' });
      if (lines) {
        var ol = api.el('ol', { class: 'gap-lines' });
        lines.forEach(function (l) { var li = api.el('li'); li.appendChild(build(l)); ol.appendChild(li); });
        textBox.appendChild(ol);
      } else {
        String(api.L(p.text) || '').split(/\n\s*\n/).forEach(function (para) { var pe = api.el('p'); pe.appendChild(build(para)); textBox.appendChild(pe); });
      }
      var box = api.L(p.wordBox);
      if (box && box.length) {
        var wb = api.el('div', { class: 'word-box', role: 'group', 'aria-label': 'Word box' });
        box.forEach(function (w) {
          wb.appendChild(api.el('button', { type: 'button', class: 'chip', onmousedown: function (e) { e.preventDefault(); }, onclick: function () {
            ER.sound.play('click');
            var target = (focused && !focused.readOnly) ? focused : null;
            if (!target) Object.keys(inputs).some(function (k) { if (!inputs[k].readOnly && !inputs[k].value.trim()) { target = inputs[k]; return true; } return false; });
            if (!target) return;
            target.value = w; target.classList.remove('wrong');
            // move on to the next empty gap
            var ids = Object.keys(inputs), idx = ids.indexOf(target.getAttribute('data-gap'));
            focused = null;
            for (var j = 1; j <= ids.length; j++) { var nx = inputs[ids[(idx + j) % ids.length]]; if (!nx.readOnly && !nx.value.trim()) { focused = nx; break; } }
            if (focused) focused.classList.add('next'); setTimeout(function () { body.querySelectorAll('.gap.next').forEach(function (g) { g.classList.remove('next'); }); }, 600);
          } }, w));
        });
        body.appendChild(wb);
      }
      body.appendChild(textBox);
      function check() {
        var ids = Object.keys(inputs);
        if (ids.some(function (k) { return !inputs[k].value.trim(); })) return api.info(api.t('fillAll'));
        var wrong = 0;
        ids.forEach(function (k) {
          var inp = inputs[k];
          if (inp.readOnly) return;
          var ok = api.matchAny('g' + k, inp.value, gaps[k]);
          inp.classList.toggle('right', ok); inp.classList.toggle('wrong', !ok);
          if (ok) inp.readOnly = true; else { wrong++; ER.ui.shake(inp); }
        });
        if (!wrong) api.solved();
        else api.wrong(wrong < ids.length ? api.t('someRight', { n: ids.length - wrong, m: ids.length }) : null, textBox);
      }
      api.action(api.t('check'), check, { icon: 'check' });
    }
  };
})();
