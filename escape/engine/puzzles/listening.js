/* Puzzle type "listening": the browser reads a hidden text aloud (British voice preferred), then questions.
   Buttons: Play, Again, Slower. The text appears only with the last hint – or at once if the device has no voice.
   Fields: script (hidden), lang ("en-GB"), intro, questions[], revealOnHint (default: last hint) */
(function () {
  'use strict';
  ER.puzzles['listening'] = {
    render: function (body, p, api) {
      var script = ERHash.reveal(api.L(p.script) || '');
      var voice = null, slow = false;
      var status = api.el('div', { class: 'l-status', 'aria-live': 'polite' });
      var waves = api.el('div', { class: 'waves', 'aria-hidden': 'true' }, [api.el('i'), api.el('i'), api.el('i'), api.el('i'), api.el('i')]);
      function play(rate) {
        ER.sound.unlock();
        player.classList.add('playing'); status.textContent = api.t('listening');
        ER.speech.speak(script, { voice: voice, lang: p.lang || 'en-GB', rate: rate, onEnd: function () { player.classList.remove('playing'); status.textContent = ''; } })
          .then(function () { player.classList.remove('playing'); status.textContent = ''; });
      }
      var playBtn = api.el('button', { type: 'button', class: 'btn primary big', onclick: function () { play(slow ? 0.65 : 0.92); } }, [api.icon('play', 'small'), api.t('play')]);
      var againBtn = api.el('button', { type: 'button', class: 'btn secondary', onclick: function () { ER.speech.stop(); play(slow ? 0.65 : 0.92); } }, [api.icon('undo', 'small'), api.t('again')]);
      var slowBtn = api.el('button', { type: 'button', class: 'btn secondary', 'aria-pressed': 'false', onclick: function () {
        slow = !slow; slowBtn.setAttribute('aria-pressed', String(slow)); ER.speech.stop(); play(slow ? 0.65 : 0.92);
      } }, [api.icon('snail', 'small'), api.t('slower')]);
      var player = api.el('div', { class: 'player' }, [api.el('div', { class: 'speaker-icon' }, [api.icon('headset')]), waves, api.el('div', { class: 'player-buttons' }, [playBtn, againBtn, slowBtn]), status]);
      var intro = api.L(p.intro);
      if (intro) body.appendChild(api.el('p', { class: 'p-text', html: api.md(intro) }));
      body.appendChild(player);
      var transcript = api.el('div', { class: 'transcript', hidden: true }, [api.el('h3', {}, api.t('script')), api.el('p', { html: api.md(script) })]);
      body.appendChild(transcript);
      function showText(note) {
        if (note) transcript.insertBefore(api.el('p', { class: 'note' }, note), transcript.firstChild);
        transcript.hidden = false;
      }
      ER.speech.ready(p.lang || 'en-GB').then(function (v) {
        voice = v;
        if (!v) { player.classList.add('novoice'); [playBtn, againBtn, slowBtn].forEach(function (b) { b.disabled = true; }); showText(api.t('noVoice')); }
      });
      var revealAt = p.revealOnHint || api.hintCount;
      api.onHint(function (n) { if (n >= revealAt) showText(); });
      if (api.hintsOpened() >= revealAt) showText();
      var list = api.el('div', { class: 'questions' });
      body.appendChild(list);
      var q = ER.ui.questions(list, api.L(p.questions) || [], api);
      api.action(api.t('check'), function () {
        if (!q.allAnswered()) return api.info(api.t('answerAll'));
        var r = q.check();
        if (!r.wrong) { ER.speech.stop(); api.solved(); }
        else api.wrong(r.wrong < r.total ? api.t('someRight', { n: r.total - r.wrong, m: r.total }) : null, null);
      }, { icon: 'check' });
    }
  };
})();
