/* Puzzle type "code-lock": a number or letter lock. Arrows or typing; unlimited tries.
   Fields: kind ("digits" | "letters"), length, check (hash), note (text above the lock), slotImages[] (pictures above the wheels) */
(function () {
  'use strict';
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', DIGITS = '0123456789';
  ER.puzzles['code-lock'] = {
    render: function (body, p, api) {
      var chars = p.kind === 'letters' ? LETTERS : DIGITS, len = p.length || 4;
      var note = api.L(p.note);
      if (note) body.appendChild(api.el('div', { class: 'lock-note parchment-text', html: api.md(ERHash.reveal(note)) }));
      var images = api.L(p.slotImages) || [];
      var inputs = [];
      var wheels = api.el('div', { class: 'wheels' });
      for (var i = 0; i < len; i++) (function (i) {
        var inp = api.el('input', { type: 'text', class: 'wheel-input', maxlength: '1', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', inputmode: p.kind === 'letters' ? 'text' : 'numeric', 'aria-label': 'Position ' + (i + 1) });
        function set(ch) { inp.value = ch; lock.classList.remove('wrong'); }
        function step(d) {
          ER.sound.play('click');
          var cur = chars.indexOf(inp.value.toUpperCase());
          set(chars.charAt(cur < 0 ? (d > 0 ? 0 : chars.length - 1) : (cur + d + chars.length) % chars.length));
        }
        inp.addEventListener('input', function () {
          var v = inp.value.toUpperCase().replace(p.kind === 'letters' ? /[^A-Z]/g : /[^0-9]/g, '');
          inp.value = v.slice(-1);
          if (inp.value && inputs[i + 1]) inputs[i + 1].focus();
        });
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowUp') { e.preventDefault(); step(1); }
          else if (e.key === 'ArrowDown') { e.preventDefault(); step(-1); }
          else if (e.key === 'Backspace' && !inp.value && inputs[i - 1]) inputs[i - 1].focus();
          else if (e.key === 'Enter') { e.preventDefault(); tryOpen(); }
        });
        inp.addEventListener('focus', function () { inp.select(); });
        inputs.push(inp);
        wheels.appendChild(api.el('div', { class: 'wheel' }, [
          images[i] ? api.el('img', { class: 'wheel-img', src: api.asset(images[i]), alt: '' }) : null,
          api.el('button', { type: 'button', class: 'wheel-btn', 'aria-label': 'Up', onclick: function () { step(1); } }, [api.icon('up', 'small')]),
          inp,
          api.el('button', { type: 'button', class: 'wheel-btn', 'aria-label': 'Down', onclick: function () { step(-1); } }, [api.icon('down', 'small')])
        ]));
      })(i);
      var lock = api.el('div', { class: 'lock' + (images.length ? ' with-images' : '') }, [
        api.el('div', { class: 'shackle', 'aria-hidden': 'true' }),
        api.el('div', { class: 'lock-body' }, [api.el('div', { class: 'keyhole', 'aria-hidden': 'true' }), wheels])
      ]);
      body.appendChild(lock);
      function tryOpen() {
        var code = inputs.map(function (x) { return x.value; }).join('');
        if (code.length < len) return api.info(api.t('fillAll'));
        if (api.match('c', code, p.check)) {
          inputs.forEach(function (x) { x.readOnly = true; });
          lock.classList.add('open');
          ER.sound.play('unlock');
          api.solved(1500, true);
        } else {
          lock.classList.remove('wrong'); void lock.offsetWidth; lock.classList.add('wrong');
          api.wrong(null, lock);
        }
      }
      api.action(api.t('open'), tryOpen, { icon: 'key' });
    }
  };
})();
