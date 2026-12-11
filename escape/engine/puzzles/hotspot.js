/* Puzzle type "hotspot": tap the right thing in a picture.
   Fields: image, note (clue text), targets[{ id, label, x, y, w, h (percent of the picture), feedback }], check (hash of the right id) */
(function () {
  'use strict';
  ER.puzzles['hotspot'] = {
    render: function (body, p, api) {
      var note = api.L(p.note);
      if (note) body.appendChild(api.el('div', { class: 'hs-note', html: api.md(note) }));
      var img = api.el('img', { class: 'hs-img', src: api.asset(p.image), alt: api.L(p.alt) || '' });
      var wrap = api.el('div', { class: 'hs-wrap' }, [img]);
      var done = false;
      function ring(x, y, cls) {
        var r = api.el('span', { class: 'hs-ring ' + (cls || ''), style: { left: x + '%', top: y + '%' } });
        wrap.appendChild(r);
        setTimeout(function () { r.remove(); }, cls === 'found' ? 4000 : 900);
      }
      // bigger areas first, so smaller ones lie on top
      (p.targets || []).slice().sort(function (a, b) { return b.w * b.h - a.w * a.h; }).forEach(function (tg) {
        var b = api.el('button', { type: 'button', class: 'hs-target', 'aria-label': api.L(tg.label) || tg.id,
          style: { left: tg.x + '%', top: tg.y + '%', width: tg.w + '%', height: tg.h + '%' } });
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          if (done) return;
          var cx = tg.x + tg.w / 2, cy = tg.y + tg.h / 2;
          if (api.match('t', tg.id, p.check)) {
            done = true; ring(cx, cy, 'found'); b.classList.add('found');
            api.solved(1300);
          } else {
            ring(cx, cy, 'miss');
            api.wrong(api.L(tg.feedback) || api.t('nothingHere'), null);
          }
        });
        wrap.appendChild(b);
      });
      wrap.addEventListener('click', function (e) {
        if (done) return;
        var r = wrap.getBoundingClientRect();
        ring((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100, 'miss');
        api.wrong(api.t('nothingHere'), null);
      });
      body.appendChild(wrap);
    }
  };
})();
