/* Escape-room engine – answer hashing and light text hiding.
   Used by the game (engine) and by tools/build-room.html, so both always agree.
   This is NOT security: it only keeps answers out of "view source". */
(function (g) {
  'use strict';

  // cyrb53: small, fast 53-bit string hash (public domain, bryc)
  function cyrb53(str, seed) {
    seed = seed || 0;
    var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
    h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
    h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  // How every typed or chosen answer is compared:
  // case and outer spaces do not matter, curly quotes = straight quotes,
  // several spaces = one space, a final full stop / exclamation mark is ignored.
  function norm(s) {
    return String(s == null ? '' : s)
      .normalize('NFC')
      .replace(/[‘’ʼ`´]/g, "'")
      .replace(/[“”„]/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .replace(/[.!]+$/, '')
      .trim();
  }

  function h(salt, value) { return cyrb53(salt + '|' + norm(value)); }

  // Hide texts such as hints and listening scripts from "view source".
  function hide(s) {
    if (typeof s !== 'string') return s;
    var b = btoa(unescape(encodeURIComponent(s)));
    return '~' + b.split('').reverse().join('');
  }
  function reveal(s) {
    if (typeof s !== 'string' || s.charAt(0) !== '~') return s;
    return decodeURIComponent(escape(atob(s.slice(1).split('').reverse().join(''))));
  }

  g.ERHash = { cyrb53: cyrb53, norm: norm, h: h, hide: hide, reveal: reveal };
})(typeof window !== 'undefined' ? window : globalThis);
