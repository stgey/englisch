/* Puzzle type "matching": match words (left) with meanings (right).
   Tap a word, then tap its partner (works with touch and mouse); dragging from left to right also works.
   Fields: left[], right[], pairs[hash, …], leftTitle, rightTitle */
(function () {
  'use strict';
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  ER.puzzles['matching'] = {
    render: function (body, p, api) {
      var left = api.L(p.left), right = shuffle(api.L(p.right)), pairsHash = api.L(p.pairs);
      var pairs = {}, locked = {}, selected = null, colorN = 0;
      var colL = api.el('div', { class: 'm-col left' }), colR = api.el('div', { class: 'm-col right' });
      if (p.leftTitle || p.rightTitle) {
        colL.appendChild(api.el('div', { class: 'm-title' }, api.L(p.leftTitle) || ''));
        colR.appendChild(api.el('div', { class: 'm-title' }, api.L(p.rightTitle) || ''));
      }
      var lBtns = left.map(function (w, i) {
        var b = api.el('button', { type: 'button', class: 'm-item', 'data-i': i, 'aria-pressed': 'false' }, [api.el('span', { class: 'm-num', 'aria-hidden': 'true' }), api.el('span', { html: api.md(w) })]);
        b.addEventListener('click', function () { pickLeft(i); });
        colL.appendChild(b); return b;
      });
      var rBtns = right.map(function (w, j) {
        var b = api.el('button', { type: 'button', class: 'm-item', 'data-j': j }, [api.el('span', { class: 'm-num', 'aria-hidden': 'true' }), api.el('span', { html: api.md(w) })]);
        b.addEventListener('click', function () { pickRight(j); });
        colR.appendChild(b); return b;
      });
      body.appendChild(api.el('p', { class: 'p-help' }, api.L(p.help) || 'Tap a word on the left, then tap the right meaning.'));
      body.appendChild(api.el('div', { class: 'matching' }, [colL, colR]));

      function rightOf(i) { return pairs[i]; }
      function leftOf(j) { var r = null; Object.keys(pairs).forEach(function (k) { if (pairs[k] === j) r = +k; }); return r; }
      function paint() {
        var nums = {}; var n = 0;
        lBtns.forEach(function (b, i) {
          b.classList.toggle('selected', selected === i);
          b.setAttribute('aria-pressed', String(selected === i));
          var j = rightOf(i), num = b.querySelector('.m-num');
          b.classList.toggle('paired', j != null); b.classList.toggle('locked', !!locked[i]);
          if (j != null) { n++; nums[j] = n; num.textContent = n; b.style.setProperty('--pc', 'var(--pair' + ((n - 1) % 8) + ')'); } else num.textContent = '';
        });
        rBtns.forEach(function (b, j) {
          var i = leftOf(j), num = b.querySelector('.m-num');
          b.classList.toggle('paired', i != null); b.classList.toggle('locked', i != null && !!locked[i]);
          num.textContent = nums[j] || '';
          if (nums[j]) b.style.setProperty('--pc', 'var(--pair' + ((nums[j] - 1) % 8) + ')');
        });
      }
      function pickLeft(i) {
        if (locked[i]) return;
        ER.sound.play('click');
        if (pairs[i] != null && selected !== i) { delete pairs[i]; }
        selected = selected === i ? null : i;
        paint();
      }
      function pickRight(j) {
        var i0 = leftOf(j);
        if (i0 != null && locked[i0]) return;
        ER.sound.play('click');
        if (selected == null) { if (i0 != null) { delete pairs[i0]; paint(); } else api.info(api.L(p.help) || 'Tap a word on the left first.'); return; }
        if (i0 != null) delete pairs[i0];
        pairs[selected] = j;
        selected = null;
        paint();
      }
      // drag from a word to a meaning (mouse or finger)
      lBtns.forEach(function (b, i) {
        b.addEventListener('pointerdown', function (e) {
          if (locked[i]) return;
          var startX = e.clientX, startY = e.clientY, moved = false;
          function move(ev) { if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 12) moved = true; }
          function up(ev) {
            document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up);
            if (!moved) return;
            var t = document.elementFromPoint(ev.clientX, ev.clientY);
            var rb = t && t.closest && t.closest('.m-col.right .m-item');
            if (rb) { selected = i; pickRight(+rb.getAttribute('data-j')); }
          }
          document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
        });
      });
      api.action(api.t('check'), function () {
        if (Object.keys(pairs).length < left.length) return api.info(api.t('matchAll'));
        var wrong = 0;
        left.forEach(function (w, i) {
          if (locked[i]) return;
          if (api.matchAny('m', w + '=>' + right[pairs[i]], pairsHash)) locked[i] = true;
          else { wrong++; ER.ui.shake(lBtns[i]); ER.ui.shake(rBtns[pairs[i]]); delete pairs[i]; }
        });
        selected = null; paint();
        if (!wrong) api.solved();
        else api.wrong(wrong < left.length ? api.t('someRight', { n: left.length - wrong, m: left.length }) : null, null);
      }, { icon: 'check' });
      paint();
    }
  };
})();
