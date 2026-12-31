// Last thing on the page of the Empire beta (./head.js): fetches the game, or says why not. `lcParts` is written by the build.
(function (parts) {
  if (window.lcMayPlay) {
    parts.preload.forEach(function (href) {
      var l = document.createElement('link');
      l.rel = 'modulepreload'; l.crossOrigin = ''; l.href = href;
      document.head.appendChild(l);
    });
    var s = document.createElement('script');
    s.type = 'module'; s.crossOrigin = ''; s.src = parts.main;
    document.body.appendChild(s);
    // How long it took to be up, or that the player left before it was: one event a visit, `empire_loaded` {seconds, up, broke}.
    var since = Date.now(), told = false, broke = '';
    var tell = function (up) {
      if (told || !parts.tell.key || navigator.webdriver || navigator.doNotTrack === '1' || /[?&]analytics=off/.test(location.search)) return;
      told = true;
      var who = null;
      try { who = JSON.parse(localStorage.getItem('ph_' + parts.tell.key + '_posthog')).distinct_id; } catch (e) { /* not known here yet */ }
      navigator.sendBeacon(parts.tell.host + '/i/v0/e/', JSON.stringify({
        api_key: parts.tell.key, event: 'empire_loaded', distinct_id: who || 'loading-' + since.toString(36) + '-' + Math.random().toString(36).slice(2),
        properties: { seconds: Math.round((Date.now() - since) / 1000), up: up, broke: broke, known: !!who, mode: 'empire', build: parts.tell.build, lang: document.documentElement.lang, cores: navigator.hardwareConcurrency || 0, memory: navigator.deviceMemory || 0, $host: location.host, $pathname: location.pathname, $raw_user_agent: navigator.userAgent },
      }));
    };
    window.addEventListener('pagehide', function () { tell(false); });
    window.addEventListener('error', function (e) { if (!told && e.message) broke = String(e.message).slice(0, 200); });
    s.onerror = function () { broke = 'the game could not be fetched'; };
    // Once the game is up nothing reads `empire=1` again, and it goes out of the address (./head.js puts it back on a reload).
    var tidy = setInterval(function () {
      var l = document.querySelector('.lc-loading');
      if (!document.querySelector('[data-ui="menu-button"]') || (l && l.getAttribute('data-state') !== 'done')) return;
      clearInterval(tidy);
      tell(true);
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
