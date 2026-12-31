// Last thing on the page of the Empire beta (./head.js): fetches the game, or says why not. `lcParts` is written by the build.
(function (parts) {
  if (window.lcMayPlay) {
    var ask = function (href) {
      var l = document.createElement('link'), css = /\.css$/.test(href);
      l.rel = css ? 'preload' : 'modulepreload'; l.crossOrigin = ''; l.href = href;
      if (css) l.as = 'style';
      document.head.appendChild(l);
    };
    parts.preload.forEach(ask);
    var s = document.createElement('script');
    s.type = 'module'; s.crossOrigin = ''; s.src = parts.main;
    document.body.appendChild(s);
    // And all that it will ask for in its turn, at once: the Empire's code, its words in her language (as src/i18n pickLang finds it:
    // a wrong guess costs a file), and the world every new Empire opens in (tools/bake-world.main.ts; src/app/baked-world.ts takes it).
    var lang = 'en', said = [new URLSearchParams(location.search).get('lang')];
    try { said.push(localStorage.getItem('little-city.lang')); } catch (e) { /* not known */ }
    said = said.concat(navigator.languages || [navigator.language]);
    for (var i = 0; i < said.length; i++) {
      var tag = said[i] && String(said[i]).toLowerCase().split(/[-_]/)[0];
      if (tag && parts.langs[tag]) { lang = tag; break; }
    }
    parts.more.concat(parts.langs[lang]).forEach(ask);
    if (parts.world && window.fetch) parts.worldSoon = fetch(parts.world).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).catch(function () { return null; });
    // How long it took to be up, or that the player left before it was: one event a visit, `empire_loaded` {seconds, up, broke, and `spent`}.
    var since = Date.now(), told = false, broke = '', up = 0, drawn = null;
    // Where the time went: whole seconds since the page was asked for, null for what had not come yet. `page`: this script ran. `fetched`:
    // the last of the game's files (code, styles, its world) that came before it `ran`: all its code had, and the first frame was asked
    // for. `framed`: that frame was worked through. `drawn`: the loading drawing had given way to the first picture (a new Empire's film
    // may play before the game under it is up: `up` and `seconds` are the game's). `files`, `kb`: those
    // files, and what of them came over the line (0: kept from a visit before).
    var whole = function (ms) { return ms === null ? null : Math.round(ms / 1000); };
    var began = performance.now();
    var spent = parts.spent = function () {
      var mark = function (name) { var m = performance.getEntriesByName('lc:' + name)[0]; return m ? m.startTime : null; };
      var ran = mark('asked'), last = null, files = 0, bytes = 0;
      performance.getEntriesByType('resource').forEach(function (r) {
        if (!/\/empire\/assets\/[^?]*\.(js|css)$|\/world-[^/]*\.bin$/.test(r.name) || !r.responseEnd || (ran !== null && r.responseEnd > ran)) return;
        files++;
        bytes += r.transferSize || 0;
        last = Math.max(last || 0, r.responseEnd);
      });
      return { page: whole(began), fetched: whole(last), ran: whole(ran), framed: whole(mark('first-frame')), drawn: whole(drawn), files: files, kb: Math.round(bytes / 1024) };
    };
    var tell = function () {
      if (told || !parts.tell.key || navigator.webdriver || navigator.doNotTrack === '1' || /[?&]analytics=off/.test(location.search)) return;
      told = true;
      var who = null, went = {};
      try { who = JSON.parse(localStorage.getItem('ph_' + parts.tell.key + '_posthog')).distinct_id; } catch (e) { /* not known here yet */ }
      try { went = spent(); } catch (e) { /* the rest is told all the same */ }
      navigator.sendBeacon(parts.tell.host + '/i/v0/e/', JSON.stringify({
        api_key: parts.tell.key, event: 'empire_loaded', distinct_id: who || 'loading-' + since.toString(36) + '-' + Math.random().toString(36).slice(2),
        properties: { seconds: Math.round(((up || Date.now()) - since) / 1000), up: up > 0, broke: broke, page: went.page, fetched: went.fetched, ran: went.ran, framed: went.framed, drawn: went.drawn, files: went.files, kb: went.kb, known: !!who, mode: 'empire', build: parts.tell.build, lang: document.documentElement.lang, cores: navigator.hardwareConcurrency || 0, memory: navigator.deviceMemory || 0, $host: location.host, $pathname: location.pathname, $raw_user_agent: navigator.userAgent },
      }));
    };
    window.addEventListener('pagehide', tell);
    window.addEventListener('error', function (e) { if (!told && e.message) broke = String(e.message).slice(0, 200); });
    s.onerror = function () { broke = 'the game could not be fetched'; };
    // Once the game is up nothing reads `empire=1` again, and it goes out of the address (./head.js puts it back on a reload).
    var tidy = setInterval(function () {
      var l = document.querySelector('.lc-loading');
      if (drawn === null && (!l || l.style.opacity === '0')) drawn = performance.now();
      if (up && drawn !== null) {
        clearInterval(tidy);
        tell();
      }
      if (up || !document.querySelector('[data-ui="menu-button"]') || (l && l.getAttribute('data-state') !== 'done')) return;
      up = Date.now();
      var q = new URLSearchParams(location.search);
      q.delete('empire');
      history.replaceState(history.state, '', location.pathname + (String(q) ? '?' + q : '') + location.hash);
    }, 500);
    return;
  }
  var words = {
    en: ['The Empire beta only runs on computers for now, not phones or tablets.', 'Back to Little City'],
    zh: ['帝国测试版目前只能在电脑上运行，不支持手机和平板。', '返回 Little City'],
    es: ['Por ahora, la beta de Imperio solo funciona en ordenadores, no en móviles ni tabletas.', 'Volver a Little City'],
    fr: ['Pour l’instant, la bêta d’Empire ne fonctionne que sur ordinateur, pas sur téléphone ni tablette.', 'Retour à Little City'],
    pt: ['Por enquanto, o beta do Império só funciona em computadores, não em celulares ou tablets.', 'Voltar a Little City'],
    ja: ['帝国ベータ版は、今のところパソコンでのみ遊べます。スマートフォンとタブレットには対応していません。', 'Little City に戻る'],
    ko: ['제국 베타는 아직 컴퓨터에서만 할 수 있어요. 휴대폰과 태블릿은 지원하지 않아요.', 'Little City로 돌아가기'],
    de: ['Die Imperium-Beta läuft vorerst nur auf Computern, nicht auf Handys oder Tablets.', 'Zurück zu Little City'],
    tr: ['İmparatorluk betası şimdilik yalnızca bilgisayarlarda çalışıyor, telefon ve tabletlerde değil.', 'Little City’ye dön'],
  }[(document.documentElement.lang || 'en').slice(0, 2)];
  var line = document.querySelector('.lc-loading-line'), a = document.createElement('a');
  line.textContent = words[0];
  a.textContent = words[1]; a.href = '/'; a.className = 'lc-loading-line';
  a.style.cssText = 'pointer-events:auto;color:inherit;opacity:1';
  line.parentNode.appendChild(a);
  document.querySelector('.lc-loading').setAttribute('data-state', 'shut');
})(lcParts);
