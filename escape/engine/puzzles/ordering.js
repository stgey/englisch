/* Puzzle type "ordering": put cards in the right order. Tap a card to add it to the row; tap it again to take it back.
   Fields: items[] (any order – they are shuffled), check[hash per position], help */
(function () {
  'use strict';
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  ER.puzzles['ordering'] = {
    render: function (body, p, api) {
      var items = shuffle(api.L(p.items)), check = api.L(p.check), placed = [];
      var row = api.el('ol', { class: 'o-row' + (p.layout === 'words' ? ' words' : ''), 'aria-label': 'Your order' });
      var pool = api.el('div', { class: 'o-pool' + (p.layout === 'words' ? ' words' : '') });
      var help = api.L(p.help);
      if (help) body.appendChild(api.el('p', { class: 'p-help', html: api.md(help) }));
      if (p.labels) body.appendChild(api.el('div', { class: 'o-ends' }, [api.el('span', {}, api.L(p.labels)[0]), api.el('span', {}, api.L(p.labels)[1])]));
      body.appendChild(row);
      body.appendChild(pool);
      function render() {
        row.innerHTML = ''; pool.innerHTML = '';
        placed.forEach(function (idx, pos) {
          row.appendChild(api.el('li', {}, [api.el('button', { type: 'button', class: 'o-card placed', 'aria-label': (pos + 1) + ': ' + items[idx], onclick: function () { ER.sound.play('click'); placed.splice(pos, 1); render(); } }, [api.el('span', { class: 'o-pos' }, String(pos + 1)), api.el('span', { html: api.md(items[idx]) })])]));
        });
        for (var k = placed.length; k < items.length; k++) row.appendChild(api.el('li', { class: 'o-empty' }, [api.el('span', { class: 'o-pos' }, String(k + 1))]));
        items.forEach(function (it, idx) {
          if (placed.indexOf(idx) >= 0) return;
          pool.appendChild(api.el('button', { type: 'button', class: 'o-card', onclick: function () { ER.sound.play('click'); placed.push(idx); render(); } }, [api.el('span', { html: api.md(it) })]));
        });
      }
      api.action(api.t('clear'), function () { placed = []; render(); }, { secondary: true, icon: 'undo' });
      api.action(api.t('check'), function () {
        if (placed.length < items.length) return api.info(api.t('orderAll'));
        var right = 0;
        placed.forEach(function (idx, pos) { if (api.match('o' + pos, items[idx], check[pos])) right++; });
        if (right === items.length) { row.classList.add('right'); api.solved(); }
        else api.wrong(api.t('inPlace', { n: right, m: items.length }), row);
      }, { icon: 'check' });
      render();
    }
  };
})();
