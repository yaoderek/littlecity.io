// First thing on the page of the Empire beta, littlecity.io/empire/ (tools/build-empire-beta.mjs puts it there). It runs before
// anything of the game is fetched. Plain old JavaScript: any browser must be able to read it and be told.
//
// 1. Whether this may play: any computer (Derek, 2026-12-30); a phone or a tablet has not the memory, and gets a line and none
//    of the game. ?pass=1 lets anything in, and is remembered.
// 2. The address: always the player's own empire. Of the rest only the language and a few switches are kept: no prepared scene,
//    playtest panel or town link opens here.
// 3. A wall round the live game's storage, which is the same browser storage. The beta's code is older than the live game's and
//    may not read its newest towns, so it never sees them: every key and database it asks for is its own (`empire:…`), but
//    the empire itself, under its real name so that it carries over when Empire comes to the live game, and a few choices
//    that belong to the player (language, loudness, PostHog's id).
(function () {
  var own = 'empire:', S = Storage.prototype, F = IDBFactory.prototype;
  var shared = /^(lc:graphics\.|lc:quality\.empire$|lc:empire-beta\.|little-city\.(lang|sound|sound-volume|music-volume)$|ph_|__ph)/;
  var key = function (k) { k = String(k); return shared.test(k) ? k : own + k; };
  var base = function (n) { n = String(n); return /^little-city-lights(-made)?$/.test(n) ? n : own + n; };
  var get = S.getItem, set = S.setItem, remove = S.removeItem, open = F.open, drop = F.deleteDatabase;
  S.getItem = function (k) { return get.call(this, key(k)); };
  S.setItem = function (k, v) { return set.call(this, key(k), v); };
  S.removeItem = function (k) { return remove.call(this, key(k)); };
  S.clear = function () {};
  F.open = function (n, v) { return v === undefined ? open.call(this, base(n)) : open.call(this, base(n), v); };
  F.deleteDatabase = function (n) { return drop.call(this, base(n)); };

  var asked = new URLSearchParams(location.search), kept = new URLSearchParams();
  var pass = asked.get('pass') === '1';
  try {
    if (pass) localStorage.setItem('lc:empire-beta.pass', '1');
    else pass = localStorage.getItem('lc:empire-beta.pass') === '1';
  } catch (e) { /* no storage: asked again next time */ }
  ['lang', 'opening', 'analytics', 'graphics', 'quality', 'replay'].forEach(function (k) { if (asked.get(k) !== null) kept.set(k, asked.get(k)); });
  kept.set('empire', '1');
  history.replaceState(null, '', location.pathname + '?' + kept);

  // (An iPad says it is a Mac, but no Mac has a touch screen.)
  var ua = navigator.userAgent, handheld = /Android|iPhone|iPad|iPod|Mobile/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  window.lcMayPlay = pass || !handheld;

  // 4. What is typed into the feedback form (src/ui/beta/form.ts) is no key of the game's: a W there must not sail the ship.
  //    Heard here, before any of the game's own listeners is made.
  var typed = function (e) {
    var t = e.target;
    if (!t || !t.closest || !t.closest('.lc-beta-form')) return;
    e.stopImmediatePropagation();
    if (e.type === 'keydown' && e.key === 'Escape') t.closest('.lc-beta-form').querySelector('[data-ui="beta-close"]').click();
  };
  window.addEventListener('keydown', typed, true);
  window.addEventListener('keyup', typed, true);
})();
