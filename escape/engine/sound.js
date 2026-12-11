/* Escape-room engine – sound effects and background music.
   All sounds are generated in the browser (Web Audio), so no audio files and no licences are needed.
   Everything works without sound; sound is only extra atmosphere. */
(function () {
  'use strict';
  var ER = window.ER = window.ER || {};
  var ctx = null, master = null, sfxOn = true, musicOn = false, music = null;

  function ac() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = 0.6;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, at, dur, type, vol, slideTo, dest) {
    var c = ac(); if (!c) return;
    var t = c.currentTime + (at || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(at, dur, vol, freq, freqTo) {
    var c = ac(); if (!c) return;
    var t = c.currentTime + (at || 0);
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(freq || 1000, t);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.05);
  }

  var FX = {
    click: function () { tone(700, 0, 0.06, 'triangle', 0.12); },
    right: function () { [523, 659, 784].forEach(function (f, i) { tone(f, i * 0.09, 0.22, 'triangle', 0.22); }); },
    wrong: function () { tone(196, 0, 0.28, 'sawtooth', 0.12, 140); },
    unlock: function () { noise(0, 0.07, 0.5, 2500); noise(0.1, 0.06, 0.4, 1800); tone(988, 0.18, 0.35, 'sine', 0.18); tone(1319, 0.28, 0.5, 'sine', 0.14); },
    whoosh: function () { noise(0, 0.45, 0.25, 400, 3000); },
    ping: function () { tone(1175, 0, 0.12, 'sine', 0.2); tone(1568, 0.11, 0.2, 'sine', 0.16); },
    item: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, i * 0.07, 0.3, 'sine', 0.15); }); },
    map: function () { [659, 880, 1109].forEach(function (f, i) { tone(f, i * 0.12, 0.6, 'sine', 0.12); }); },
    gate: function () { tone(70, 0, 1.8, 'sawtooth', 0.1, 55); noise(0, 1.6, 0.12, 300, 180); tone(140, 0.3, 1.2, 'square', 0.03, 120); },
    boo: function () { tone(330, 0, 0.9, 'sine', 0.25, 160); tone(335, 0, 0.9, 'sine', 0.15, 165); },
    win: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i * 0.13, i === 5 ? 0.8 : 0.2, 'triangle', 0.2); }); }
  };

  function play(name) { if (!sfxOn || !FX[name]) return; try { FX[name](); } catch (e) { /* never break the game */ } }

  // quiet, slow, slightly mysterious music: low drone + soft bells
  function startMusic() {
    var c = ac(); if (!c || music) return;
    var g = c.createGain(); g.gain.value = 0.0001; g.connect(master);
    g.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 3);
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.connect(g);
    var oscs = [110, 164.81, 220.5].map(function (f) {
      var o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(lp); o.start(); return o;
    });
    var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 250;
    lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    var bells = [440, 523.25, 587.33, 659.25, 783.99, 880];
    var timer = setInterval(function () {
      if (Math.random() < 0.6) tone(bells[Math.floor(Math.random() * bells.length)], 0, 2.5, 'sine', 0.03, null, g);
    }, 2600);
    music = { g: g, oscs: oscs.concat([lfo]), timer: timer };
  }
  function stopMusic() {
    if (!music) return;
    var m = music; music = null; clearInterval(m.timer);
    try { m.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8); } catch (e) { }
    setTimeout(function () { m.oscs.forEach(function (o) { try { o.stop(); } catch (e) { } }); }, 900);
  }

  ER.sound = {
    unlock: function () { ac(); },
    play: play,
    get sfx() { return sfxOn; },
    get music() { return musicOn; },
    setSfx: function (on) { sfxOn = !!on; },
    setMusic: function (on) { musicOn = !!on; if (musicOn) startMusic(); else stopMusic(); }
  };
})();
