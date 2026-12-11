/* Escape-room engine – user interface: screens, dialogues, map, bag, hints, animations. */
(function () {
  'use strict';
  var ER = window.ER = window.ER || {};
  var S = function () { return ER.state; };

  /* ---------- default texts (a room can override any of them in "ui") ---------- */
  var T = {
    start: 'Start', teamLabel: 'Your team name:', teamPlaceholder: 'e.g. The Night Owls',
    levelLabel: 'Choose your level:', explorer: 'Explorer', explorerSub: 'easier',
    expert: 'Expert', expertSub: 'more difficult', howTo: 'How to play',
    sound: 'Sound effects', music: 'Music', next: 'Next', back: 'Back', check: 'Check', open: 'Open the lock',
    map: 'Map', bag: 'Bag', bagTitle: 'Your bag', bagEmpty: 'Your bag is empty.', close: 'Close',
    askHint: 'Ask {name}', hintTitle: 'Message from {name}',
    hintCost: 'This hint costs {min} minute. Open it?', hintYes: 'Yes, open it', hintNo: 'No, thanks',
    hintNone: 'No hints yet. Tap the button for a hint.', hintMore: 'Get a hint (+{min} min)', hintNoMore: 'That was the last hint for this task.',
    task: 'Task {n} of {m}', go: "Let's go!", here: 'You are here', locked: 'Locked', done: 'Done',
    found: 'You found {item}!', letter: 'Letter for the secret code:', putInBag: 'Put it in the bag',
    teamNeeded: 'Please type your team name.', levelNeeded: 'Please choose a level.',
    wrong: ['Not quite. Try again!', 'Almost! Have another look.', "Hmm, that's not it. You can do it!", 'Oops! Try again.'],
    right: ['Well done!', 'Great!', 'Brilliant!', 'Super!', 'Fantastic!'],
    nothingHere: 'Nothing here. Look again!', answerAll: 'Please answer all the questions first.',
    fillAll: 'Please fill in all the gaps.', matchAll: 'Please match all the words first.',
    orderAll: 'Please put all the cards in order first.', someRight: '{n} of {m} are right. Try the others again!',
    inPlace: '{n} of {m} are in the right place.', clear: 'Start again',
    play: 'Play', again: 'Again', slower: 'Slower', listening: 'Listening …',
    noVoice: 'Your device cannot read the text aloud. Please read it here:', script: 'The text',
    escaped: 'Escaped!', team: 'Team', level: 'Level', playTime: 'Playing time', hints: 'Hints',
    penalty: 'Extra time', total: 'Total time', date: 'Date', screenshot: 'Take a screenshot and show it to your teacher!',
    leave: 'Do you really want to leave? Your game is not saved.',
    teacher: 'Teacher mode', jump: 'Jump to', noRoom: 'No room selected. Please use the link from your teacher.',
    roomMissing: 'This room could not be loaded.', notBuilt: 'This room.json has not been built yet (tools/build-room.html).',
    loading: 'Loading …', message: 'Message'
  };
  function t(key, vars) {
    var room = S() && S().room, v = (room && room.ui && room.ui[key] != null) ? room.ui[key] : T[key];
    if (Array.isArray(v)) v = v[Math.floor(Math.random() * v.length)];
    v = String(v == null ? key : v);
    if (vars) Object.keys(vars).forEach(function (k) { v = v.split('{' + k + '}').join(vars[k]); });
    return v;
  }

  /* ---------- small DOM helpers ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach(function (p) { e.style.setProperty(p, v[p]); });
      else e.setAttribute(k, v === true ? '' : v);
    });
    [].concat(kids || []).forEach(function add(c) {
      if (c == null || c === false) return;
      if (Array.isArray(c)) return c.forEach(add);
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // tiny markup: **bold**, *italic*, [word] or [word|key] = tappable glossary word, new line = line break
  function md(s) {
    s = ER.L(s);
    if (s == null) return '';
    var gl = (S().room && S().room.glossary) || {};
    s = esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\[([^\]|]+)(?:\|([^\]]+))?\]/g, function (m, w, k) {
        var key = (k || w).toLowerCase();
        return gl[key] ? '<button type="button" class="gloss" data-g="' + key + '">' + w + '</button>' : w;
      });
    return s.replace(/\n/g, '<br>');
  }
  function icon(name, cls) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'icon ' + (cls || ''));
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(ns, 'use');
    use.setAttribute('href', ER.themePath + 'icons.svg#' + name);
    svg.appendChild(use);
    return svg;
  }
  function asset(f) { return ER.asset(f); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function shake(node) { if (!node) return; node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); }

  var app, topbar, stage, toastEl, toastTimer;

  // missing picture → clearly visible placeholder with the file name
  function placeholder(name) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">' +
      '<rect width="640" height="360" fill="#3b2a5c"/><rect x="8" y="8" width="624" height="344" fill="none" stroke="#e8b84a" stroke-width="6" stroke-dasharray="18 10"/>' +
      '<text x="320" y="170" font-family="sans-serif" font-size="30" fill="#fff" text-anchor="middle">missing picture</text>' +
      '<text x="320" y="215" font-family="sans-serif" font-size="26" fill="#f6d88a" text-anchor="middle">' + esc(name) + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || img.getAttribute('data-ph')) return;
    img.setAttribute('data-ph', '1');
    img.src = placeholder(decodeURIComponent((img.getAttribute('src') || '').split('/').pop()));
  }, true);

  function toast(msg, kind) {
    toastEl = toastEl || document.getElementById('toast');
    toastEl.className = 'toast show ' + (kind || '');
    toastEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 2600);
  }

  /* ---------- modal dialogs ---------- */
  function modal(opts) {
    return new Promise(function (resolve) {
      var last = document.activeElement;
      var box = el('div', { class: 'modal ' + (opts.cls || ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title || '' });
      var back = el('div', { class: 'modal-back' }, [box]);
      function close(v) {
        document.removeEventListener('keydown', onKey);
        back.classList.add('closing');
        setTimeout(function () { back.remove(); if (last && last.focus) last.focus(); }, 180);
        resolve(v);
      }
      function onKey(e) { if (e.key === 'Escape' && opts.dismiss !== false) close(null); }
      if (opts.title) box.appendChild(el('h2', { class: 'modal-title' }, [opts.titleIcon || null, opts.title]));
      if (opts.content) box.appendChild(opts.content);
      var row = el('div', { class: 'modal-buttons' });
      (opts.buttons || [{ label: t('close'), value: true, primary: true }]).forEach(function (b) {
        row.appendChild(el('button', { type: 'button', class: 'btn ' + (b.primary ? 'primary' : 'secondary'), onclick: function () { ER.sound.play('click'); close(b.value); } }, b.label));
      });
      box.appendChild(row);
      back.addEventListener('click', function (e) { if (e.target === back && opts.dismiss !== false) close(null); });
      document.addEventListener('keydown', onKey);
      document.body.appendChild(back);
      if (opts.onOpen) opts.onOpen(box, close);
      var f = box.querySelector('.modal-buttons .primary') || box.querySelector('button');
      if (f) setTimeout(function () { f.focus(); }, 30);
    });
  }
  function confirmBox(text, yes, no) {
    return modal({ content: el('p', { class: 'confirm-text' }, text), buttons: [{ label: no || t('hintNo'), value: false }, { label: yes || t('hintYes'), value: true, primary: true }] })
      .then(function (v) { return v === true; });
  }

  // glossary words: tap → small explanation
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.gloss');
    if (!b) return;
    e.preventDefault();
    var g = (S().room.glossary || {})[b.getAttribute('data-g')];
    if (!g) return;
    modal({
      cls: 'gloss-modal', title: b.textContent,
      content: el('div', { class: 'gloss-body' }, [
        g.emoji ? el('div', { class: 'gloss-emoji', 'aria-hidden': 'true' }, g.emoji) : null,
        g.image ? el('img', { src: asset(g.image), alt: '' }) : null,
        el('p', { html: md(g.en) })
      ])
    });
  });

  /* ---------- app frame ---------- */
  function init() {
    app = document.getElementById('app');
    app.innerHTML = '';
    stage = el('main', { class: 'stage' }, [el('div', { class: 'bg' }), el('div', { class: 'mist', 'aria-hidden': 'true' }), el('div', { class: 'content' })]);
    app.appendChild(stage);
    // the stage must never scroll (focus or scrollIntoView could move it sideways)
    stage.addEventListener('scroll', function () { stage.scrollTop = 0; stage.scrollLeft = 0; });
  }
  function fatal(msg) {
    app = document.getElementById('app');
    app.innerHTML = '';
    app.appendChild(el('div', { class: 'fatal' }, [el('p', {}, msg)]));
  }

  function setBg(file) {
    var bg = stage.querySelector('.bg');
    var url = file ? 'url("' + asset(file) + '")' : 'none';
    if (bg.style.backgroundImage === url) return;
    var next = el('div', { class: 'bg fading' });
    next.style.backgroundImage = url;
    // optional focus point per picture (which part stays visible on narrow screens)
    var focus = (S().room && S().room.backgroundFocus) || {};
    if (file && focus[file]) next.style.backgroundPosition = focus[file];
    if (file) { var probe = new Image(); probe.onerror = function () { next.style.backgroundImage = 'url("' + placeholder(file) + '")'; next.style.backgroundSize = 'contain'; next.style.backgroundRepeat = 'no-repeat'; }; probe.src = asset(file); }
    stage.insertBefore(next, bg.nextSibling);
    requestAnimationFrame(function () { next.classList.remove('fading'); });
    setTimeout(function () { bg.remove(); }, 650);
  }
  function screen(bgFile, cls) {
    if (bgFile !== undefined) setBg(bgFile);
    var c = stage.querySelector('.content');
    var fresh = el('div', { class: 'content ' + (cls || '') });
    c.replaceWith(fresh);
    return fresh;
  }

  function buildTopbar() {
    if (topbar) topbar.remove();
    var st = S();
    var timer = el('span', { class: 'timer', 'aria-label': t('playTime') }, '0:00');
    var pen = el('span', { class: 'penalty', hidden: true });
    var mapBtn = el('button', { type: 'button', class: 'iconbtn', 'aria-label': t('map'), title: t('map'), onclick: function () { ER.sound.play('click'); ER.core.openMap(); } }, [icon('map')]);
    var badge = el('span', { class: 'badge', hidden: true }, '0');
    var bagBtn = el('button', { type: 'button', class: 'iconbtn bag', 'aria-label': t('bag'), title: t('bag'), onclick: function () { ER.sound.play('click'); inventory(); } }, [icon('bag'), badge]);
    var sndBtn = el('button', { type: 'button', class: 'iconbtn', 'aria-label': t('sound'), title: t('sound'), onclick: soundMenu }, [icon(ER.sound.sfx ? 'sound' : 'mute')]);
    topbar = el('header', { class: 'topbar' }, [
      el('div', { class: 'team' }, [el('span', { class: 'team-name' }, st.team), el('span', { class: 'level-tag' }, t(st.level))]),
      el('div', { class: 'clock' }, [icon('clock', 'small'), timer, pen]),
      mapBtn, bagBtn, sndBtn
    ]);
    app.insertBefore(topbar, stage);
    // teacher mode: hold the clock for 3 seconds
    var holdTimer;
    var clock = topbar.querySelector('.clock');
    clock.addEventListener('pointerdown', function () { holdTimer = setTimeout(ER.core.teacher, 3000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { clock.addEventListener(ev, function () { clearTimeout(holdTimer); }); });
    updateBag();
  }
  function fmt(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
  }
  function updateClock(playSec, penSec) {
    if (!topbar) return;
    topbar.querySelector('.timer').textContent = fmt(playSec);
    var p = topbar.querySelector('.penalty');
    p.hidden = !penSec;
    p.textContent = '+' + fmt(penSec);
  }
  function updateBag(bounce) {
    if (!topbar) return;
    var n = S().inventory.length, b = topbar.querySelector('.badge');
    b.textContent = n; b.hidden = !n;
    if (bounce) shake(topbar.querySelector('.bag'));
  }
  function soundMenu() {
    var row = function (label, on, set) {
      var input = el('input', { type: 'checkbox', role: 'switch' });
      input.checked = on;
      input.addEventListener('change', function () { set(input.checked); ER.sound.play('click'); });
      return el('label', { class: 'switch' }, [input, el('span', { class: 'slider', 'aria-hidden': 'true' }), el('span', {}, label)]);
    };
    modal({
      title: t('sound'), cls: 'small',
      content: el('div', { class: 'switches' }, [
        row(t('sound'), ER.sound.sfx, function (v) { ER.sound.setSfx(v); }),
        row(t('music'), ER.sound.music, function (v) { ER.sound.setMusic(v); })
      ])
    }).then(function () {
      var b = topbar && topbar.querySelector('.iconbtn:last-child');
      if (b) { b.innerHTML = ''; b.appendChild(icon(ER.sound.sfx ? 'sound' : 'mute')); }
    });
  }

  /* ---------- start screen ---------- */
  function startScreen(room) {
    init();
    var c = screen(room.start && room.start.background, 'start-screen');
    var level = null;
    var team = el('input', { type: 'text', id: 'team', maxlength: '30', autocomplete: 'off', placeholder: t('teamPlaceholder') });
    function lvlBtn(key) {
      return el('button', { type: 'button', class: 'level-btn', 'data-level': key, 'aria-pressed': 'false', onclick: function (e) {
        level = key; ER.sound.unlock(); ER.sound.play('click');
        c.querySelectorAll('.level-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); });
      } }, [el('strong', {}, (room.levels && room.levels[key]) || t(key)), el('small', {}, t(key + 'Sub'))]);
    }
    var sfx = el('input', { type: 'checkbox', role: 'switch' }); sfx.checked = ER.sound.sfx;
    sfx.addEventListener('change', function () { ER.sound.setSfx(sfx.checked); });
    var how = (room.start && room.start.howToPlay) || [];
    var card = el('div', { class: 'card start-card' }, [
      el('h1', { class: 'title' }, room.title),
      room.subtitle ? el('p', { class: 'subtitle' }, room.subtitle) : null,
      el('label', { for: 'team', class: 'field-label' }, t('teamLabel')), team,
      el('div', { class: 'field-label' }, t('levelLabel')),
      el('div', { class: 'levels' }, [lvlBtn('explorer'), lvlBtn('expert')]),
      el('details', { class: 'howto', open: true }, [el('summary', {}, t('howTo')), el('ol', {}, how.map(function (h) { return el('li', { html: md(h) }); }))]),
      el('label', { class: 'switch' }, [sfx, el('span', { class: 'slider', 'aria-hidden': 'true' }), el('span', {}, t('sound'))]),
      el('button', { type: 'button', class: 'btn primary big start-btn', onclick: function () {
        var name = team.value.trim();
        if (!name) { toast(t('teamNeeded'), 'bad'); shake(team); team.focus(); return; }
        if (!level) { toast(t('levelNeeded'), 'bad'); shake(c.querySelector('.levels')); return; }
        ER.sound.unlock(); ER.sound.play('right');
        ER.core.start(name, level);
      } }, t('start'))
    ]);
    c.appendChild(el('div', { class: 'scroll' }, [card]));
  }

  /* ---------- dialogue scenes ---------- */
  function charOf(who) { return (S().room.characters || {})[who] || null; }
  function avatar(who, cls) {
    var ch = charOf(who);
    if (!ch) return null;
    if (ch.image) return el('span', { class: 'avatar ' + (cls || ''), style: { 'background-image': 'url("' + asset(ch.image) + '")' }, 'aria-hidden': 'true' });
    if (ch.emoji) return el('span', { class: 'avatar emoji ' + (cls || ''), 'aria-hidden': 'true' }, ch.emoji);
    return null;
  }

  function dialogue(scene) {
    return new Promise(function (resolve) {
      var lines = (scene.lines || []).filter(function (l) { return ER.levelOk(l) && ER.L(l.text) != null; });
      if (!lines.length) return resolve();
      var c = screen(scene.background, 'dlg-screen');
      var portrait = el('div', { class: 'dlg-portrait', 'aria-hidden': 'true' });
      var who = el('div', { class: 'dlg-who' });
      var text = el('p', { class: 'dlg-text', 'aria-live': 'polite' });
      var pic = el('div', { class: 'dlg-pic', 'aria-hidden': 'true' });
      var nextBtn = el('button', { type: 'button', class: 'btn primary dlg-next' }, [t('next'), icon('arrow', 'small')]);
      var box = el('div', { class: 'dlg-box' }, [who, text, el('div', { class: 'dlg-actions' }, [nextBtn])]);
      c.appendChild(pic);
      c.appendChild(el('div', { class: 'dlg-wrap' }, [portrait, box]));
      var i = 0, lastSpeaker = null;
      function show() {
        if (i >= lines.length) { resolve(); return; }
        var l = lines[i], speaker = l.who || 'narrator', ch = charOf(speaker), isChat = !!(l.chat || (ch && ch.role === 'chat'));
        if (l.background) setBg(l.background);
        if (l.sfx) ER.sound.play(l.sfx);
        box.className = 'dlg-box ' + (isChat ? 'chat' : speaker === 'narrator' ? 'narrator' : 'speech');
        who.innerHTML = '';
        if (isChat) { who.appendChild(icon('phone', 'small')); who.appendChild(avatar(speaker, 'mini') || document.createTextNode('')); who.appendChild(document.createTextNode((ch ? ch.name : speaker) + ' · ' + t('message'))); if (!l.sfx) ER.sound.play('ping'); }
        else if (speaker !== 'narrator') { if (ch && ch.emoji && !ch.image) who.appendChild(el('span', { class: 'who-emoji', 'aria-hidden': 'true' }, ch.emoji)); who.appendChild(document.createTextNode(ch ? ch.name : speaker)); }
        text.innerHTML = md(l.text);
        // standing portrait for characters who are "here"
        if (!isChat && ch && ch.image) {
          if (lastSpeaker !== speaker) {
            portrait.innerHTML = '';
            portrait.appendChild(el('img', { src: asset(ch.image), alt: '' }));
            portrait.classList.remove('enter'); void portrait.offsetWidth; portrait.classList.add('enter');
          }
          portrait.hidden = false;
        } else if (!isChat) { portrait.hidden = true; portrait.innerHTML = ''; }
        if (!isChat) lastSpeaker = speaker;
        // optional picture (e.g. a found object)
        pic.innerHTML = '';
        if (l.image) { pic.appendChild(el('img', { src: asset(l.image), alt: '' })); pic.classList.remove('pop'); void pic.offsetWidth; pic.classList.add('pop'); }
        box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
        nextBtn.focus({ preventScroll: true });
      }
      nextBtn.addEventListener('click', function () { ER.sound.play('click'); i++; show(); });
      show();
    });
  }

  /* ---------- map ---------- */
  function mapView(mode, justUnlocked) {
    var room = S().room, st = S();
    var wrap = el('div', { class: 'mapwrap' }, [el('img', { class: 'mapimg', src: asset(room.map.image), alt: room.map.alt || 'Map' })]);
    var list = el('ol', { class: 'maplist' });
    var resolver;
    var promise = new Promise(function (r) { resolver = r; });
    room.locations.forEach(function (loc, i) {
      var state = st.done[i] ? 'done' : (i === st.unlocked ? 'current' : 'locked');
      var go = function () { if (mode === 'play' && state === 'current') { ER.sound.play('click'); resolver(i); } };
      var m = el('button', { type: 'button', class: 'marker ' + state + (i === justUnlocked ? ' new' : ''), style: { left: loc.mapPos.x + '%', top: loc.mapPos.y + '%' },
        'aria-label': (i + 1) + ' ' + loc.name + ' – ' + t(state === 'current' ? 'here' : state), disabled: (mode !== 'play' || state !== 'current') ? true : null, onclick: go },
        [el('span', { class: 'pin' }, state === 'done' ? [icon('check', 'small')] : state === 'locked' ? [icon('lock', 'small')] : String(i + 1)), el('span', { class: 'mlabel' }, loc.name)]);
      wrap.appendChild(m);
      list.appendChild(el('li', {}, [el('button', { type: 'button', class: 'mapitem ' + state, disabled: (mode !== 'play' || state !== 'current') ? true : null, onclick: go }, [
        el('span', { class: 'num' }, String(i + 1)), el('span', { class: 'name' }, loc.name),
        el('span', { class: 'state' }, state === 'current' ? (mode === 'play' ? t('go') : t('here')) : state === 'done' ? [icon('check', 'small')] : [icon('lock', 'small')])
      ])]));
    });
    return { node: el('div', { class: 'map' }, [wrap, list]), promise: promise };
  }
  function map(justUnlocked) {
    var c = screen(S().room.map.background || null, 'map-screen');
    var v = mapView('play', justUnlocked);
    c.appendChild(el('div', { class: 'scroll' }, [el('div', { class: 'card map-card' }, [el('h2', {}, S().room.map.title || S().room.title), v.node])]));
    if (justUnlocked != null) ER.sound.play('map');
    return v.promise;
  }
  function mapOverlay() {
    var v = mapView('view');
    return modal({ title: S().room.map.title || t('map'), cls: 'wide', content: v.node });
  }

  /* ---------- bag / inventory ---------- */
  function inventory() {
    var inv = S().inventory;
    var grid = el('div', { class: 'bag-grid' }, inv.length ? inv.map(function (it) {
      return el('button', { type: 'button', class: 'bag-item', onclick: function () { ER.sound.play('click'); itemDetail(it); } }, [
        el('img', { src: asset(it.item), alt: '' }), el('span', { class: 'bag-name' }, ER.L(it.name)),
        it.codePart ? el('span', { class: 'letter-badge' }, ERHash.reveal(it.codePart)) : null
      ]);
    }) : [el('p', {}, t('bagEmpty'))]);
    return modal({ title: t('bagTitle'), titleIcon: icon('bag', 'small'), cls: 'wide', content: grid });
  }
  function itemDetail(it) {
    var detail = ER.L(it.detail);
    return modal({
      title: ER.L(it.name), cls: 'item-modal',
      content: el('div', { class: 'item-detail' }, [
        el('img', { src: asset(it.item), alt: '' }),
        it.codePart ? el('p', { class: 'letter-line' }, [t('letter') + ' ', el('span', { class: 'letter-badge big' }, ERHash.reveal(it.codePart))]) : null,
        detail ? el('div', { class: 'parchment-text', html: md(ERHash.reveal(detail)) }) : null
      ])
    });
  }

  /* ---------- reward: object flies into the bag ---------- */
  function reward(r) {
    return new Promise(function (resolve) {
      ER.sound.play('item');
      var img = el('img', { class: 'reward-img', src: asset(r.item), alt: '' });
      var btn = el('button', { type: 'button', class: 'btn primary big' }, [icon('bag', 'small'), t('putInBag')]);
      var box = el('div', { class: 'reward-box' }, [
        el('div', { class: 'rays', 'aria-hidden': 'true' }), img,
        el('h2', {}, t('found', { item: ER.L(r.name) })),
        r.text ? el('p', { html: md(r.text) }) : null,
        r.codePart ? el('p', { class: 'letter-line' }, [t('letter') + ' ', el('span', { class: 'letter-badge big' }, ERHash.reveal(r.codePart))]) : null,
        btn
      ]);
      var ov = el('div', { class: 'reward-overlay', role: 'dialog', 'aria-modal': 'true' }, [box]);
      document.body.appendChild(ov);
      setTimeout(function () { btn.focus(); }, 50);
      btn.addEventListener('click', function () {
        btn.disabled = true;
        S().inventory.push(r);
        var bag = topbar && topbar.querySelector('.bag');
        if (!bag || reduced()) { ov.remove(); updateBag(true); resolve(); return; }
        ER.sound.play('whoosh');
        var a = img.getBoundingClientRect(), b = bag.getBoundingClientRect();
        var fly = el('img', { class: 'flyer', src: asset(r.item), alt: '', style: { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' } });
        document.body.appendChild(fly);
        img.style.visibility = 'hidden';
        ov.classList.add('fade');
        requestAnimationFrame(function () {
          var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
          fly.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + (40 / a.width) + ') rotate(20deg)';
          fly.style.opacity = '0.4';
        });
        setTimeout(function () { fly.remove(); ov.remove(); updateBag(true); resolve(); }, 900);
      });
    });
  }

  /* ---------- puzzle frame ---------- */
  function puzzleFrame(loc, p, n, m) {
    var c = screen(p.background || loc.background, 'puzzle-screen' + (p.type === 'hotspot' ? ' wide' : ''));
    var hintBtn = el('button', { type: 'button', class: 'btn hint-btn' }, [icon('phone', 'small'), t('askHint', { name: ER.hintSenderName() })]);
    var actions = el('div', { class: 'actions' });
    var body = el('div', { class: 'p-body' });
    var prompt = ER.L(p.prompt);
    var card = el('section', { class: 'card puzzle-card type-' + p.type, 'aria-labelledby': 'ptitle' }, [
      el('div', { class: 'p-head' }, [el('span', { class: 'p-loc' }, loc.name), el('span', { class: 'p-step' }, t('task', { n: n, m: m }))]),
      el('h2', { id: 'ptitle', class: 'p-title' }, ER.L(p.title) || ''),
      prompt ? el('div', { class: 'prompt' }, [avatar(p.promptBy), el('div', { class: 'prompt-text' }, [p.promptBy && charOf(p.promptBy) ? el('strong', { class: 'prompt-who' }, charOf(p.promptBy).name + ': ') : null, el('span', { html: md(prompt) })])]) : null,
      body,
      el('div', { class: 'p-foot' }, [hintBtn, actions])
    ]);
    c.appendChild(el('div', { class: 'scroll' }, [card]));
    return { card: card, body: body, actions: actions, hintBtn: hintBtn };
  }

  /* ---------- hint chat ---------- */
  function hintPanel(hints, opened, onMore) {
    var name = ER.hintSenderName(), min = ER.penaltyMinutes();
    var list = el('div', { class: 'chat-list' });
    function render() {
      list.innerHTML = '';
      if (!opened()) list.appendChild(el('p', { class: 'chat-empty' }, t('hintNone')));
      for (var i = 0; i < opened(); i++) {
        list.appendChild(el('div', { class: 'chat-msg' }, [avatar(ER.state.room.hintSender, 'mini'), el('div', { class: 'bubble', html: md(ERHash.reveal(hints[i])) })]));
      }
      if (opened() >= hints.length) list.appendChild(el('p', { class: 'chat-empty' }, t('hintNoMore')));
    }
    render();
    var buttons = [{ label: t('close'), value: 'close' }];
    if (opened() < hints.length) buttons.push({ label: t('hintMore', { min: min }), value: 'more', primary: true });
    return modal({ title: t('hintTitle', { name: name }), titleIcon: icon('phone', 'small'), cls: 'phone', content: list, buttons: buttons })
      .then(function (v) {
        if (v !== 'more') return;
        return confirmBox(t('hintCost', { min: min })).then(function (ok) {
          if (!ok) return hintPanel(hints, opened, onMore);
          onMore();
          ER.sound.play('ping');
          return hintPanel(hints, opened, onMore);
        });
      });
  }

  /* ---------- question list (multiple choice / short answers) ---------- */
  // used by multiple-choice, reading and listening
  function questions(container, qs, api, opts) {
    opts = opts || {};
    var items = qs.map(function (q, i) {
      var key = (opts.keyPrefix || 'q') + i;
      var row = el('div', { class: 'q' + (q.options ? ' mc' : ' short') });
      row.appendChild(el('p', { class: 'q-text' }, [el('span', { class: 'q-num' }, (i + 1) + ''), el('span', { html: md(q.text) })]));
      var state = { key: key, q: q, row: row, value: null, done: false };
      if (q.options) {
        var opt = el('div', { class: 'options', role: 'radiogroup' });
        ER.L(q.options).forEach(function (o) {
          var b = el('button', { type: 'button', class: 'opt', role: 'radio', 'aria-checked': 'false', onclick: function () {
            if (state.done) return;
            ER.sound.play('click');
            state.value = o;
            opt.querySelectorAll('.opt').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
            row.classList.remove('wrong');
          } }, [el('span', { html: md(o) })]);
          opt.appendChild(b);
        });
        row.appendChild(opt);
      } else {
        var inp = el('input', { type: 'text', class: 'short-input', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Answer ' + (i + 1) });
        inp.addEventListener('input', function () { state.value = inp.value; row.classList.remove('wrong'); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && opts.onEnter) opts.onEnter(); });
        row.appendChild(inp);
        state.input = inp;
      }
      container.appendChild(row);
      return state;
    });
    return {
      allAnswered: function () { return items.every(function (s) { return s.done || (s.value != null && String(s.value).trim() !== ''); }); },
      check: function () {
        var wrong = 0;
        items.forEach(function (s) {
          if (s.done) return;
          var ok = api.matchAny(s.key, s.value, s.q.check);
          s.row.classList.toggle('right', ok);
          s.row.classList.toggle('wrong', !ok);
          if (ok) { s.done = true; if (s.input) s.input.readOnly = true; }
          else { wrong++; shake(s.row); }
        });
        return { wrong: wrong, total: items.length };
      }
    };
  }

  /* ---------- gate opens + finish + certificate ---------- */
  function gate(closedBg) {
    return new Promise(function (resolve) {
      ER.sound.play('gate');
      var url = 'url("' + asset(closedBg) + '")';
      var ov = el('div', { class: 'gate-overlay', 'aria-hidden': 'true' }, [
        el('div', { class: 'light' }),
        el('div', { class: 'door left', style: { 'background-image': url } }),
        el('div', { class: 'door right', style: { 'background-image': url } })
      ]);
      document.body.appendChild(ov);
      requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('open'); }); });
      setTimeout(function () { ov.classList.add('fade'); resolve(); }, reduced() ? 300 : 2300);
      setTimeout(function () { ov.remove(); }, reduced() ? 900 : 3200);
    });
  }

  function confetti() {
    if (reduced()) return;
    var colors = ['#e8b84a', '#f5ead0', '#b07cf0', '#6fc3ff', '#ff8a65', '#9be37b'];
    var box = el('div', { class: 'confetti', 'aria-hidden': 'true' });
    for (var i = 0; i < 80; i++) {
      box.appendChild(el('i', { style: {
        left: Math.random() * 100 + '%', background: colors[i % colors.length],
        'animation-delay': (Math.random() * 2.5) + 's', 'animation-duration': (3 + Math.random() * 3) + 's',
        transform: 'rotate(' + Math.random() * 360 + 'deg)'
      } }));
    }
    for (var r = 0; r < 4; r++) {
      var raven = icon('raven', 'flying-raven');
      raven.style.top = (8 + r * 12) + '%';
      raven.style.animationDelay = (r * 1.4) + 's';
      box.appendChild(raven);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 12000);
  }

  function certificate(stats) {
    var room = S().room, st = S();
    var c = screen(room.finale.background, 'cert-screen');
    var rows = [
      [t('team'), st.team], [t('level'), (room.levels && room.levels[st.level]) || t(st.level)],
      [t('playTime'), fmt(stats.play)], [t('hints'), String(stats.hints)],
      [t('penalty'), '+' + fmt(stats.penalty)], [t('total'), fmt(stats.play + stats.penalty)],
      [t('date'), stats.date]
    ];
    var card = el('div', { class: 'card cert' }, [
      el('div', { class: 'seal', 'aria-hidden': 'true' }, [icon('key')]),
      el('h1', { class: 'title' }, t('escaped')),
      el('p', { class: 'subtitle' }, room.title),
      el('div', { class: 'total' }, [el('span', {}, t('total')), el('strong', {}, fmt(stats.play + stats.penalty))]),
      el('table', { class: 'stats' }, rows.map(function (r, i) { return el('tr', { class: i === 5 ? 'hl' : '' }, [el('th', {}, r[0]), el('td', {}, r[1])]); })),
      el('div', { class: 'cert-items' }, st.inventory.map(function (it) { return el('img', { src: asset(it.item), alt: ER.L(it.name) }); })),
      el('p', { class: 'cert-note' }, [icon('camera', 'small'), ' ', t('screenshot')])
    ]);
    c.appendChild(el('div', { class: 'scroll' }, [card]));
    ER.sound.play('win');
    confetti();
  }

  /* ---------- teacher mode ---------- */
  function teacher(onJump) {
    var list = el('div', { class: 'teacher-list' }, S().room.locations.map(function (loc, i) {
      return el('button', { type: 'button', class: 'btn secondary', onclick: function () { document.querySelector('.modal-back').remove(); onJump(i); } }, (i + 1) + ' · ' + loc.name);
    }));
    return modal({ title: t('teacher'), content: el('div', {}, [el('p', {}, t('jump') + ':'), list]) });
  }

  ER.ui = {
    t: t, el: el, md: md, icon: icon, esc: esc, toast: toast, modal: modal, confirm: confirmBox, shake: shake, wait: wait,
    init: init, fatal: fatal, screen: screen, setBg: setBg, buildTopbar: buildTopbar, updateClock: updateClock, updateBag: updateBag,
    startScreen: startScreen, dialogue: dialogue, map: map, mapOverlay: mapOverlay, inventory: inventory, reward: reward,
    puzzleFrame: puzzleFrame, hintPanel: hintPanel, questions: questions, gate: gate, certificate: certificate,
    confetti: confetti, teacher: teacher, fmt: fmt, avatar: avatar, reduced: reduced
  };
})();
