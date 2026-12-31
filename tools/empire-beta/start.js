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
    // Once the game is up nothing reads `empire=1` again, and it goes out of the address (./head.js puts it back on a reload).
    var tidy = setInterval(function () {
      var l = document.querySelector('.lc-loading');
      if (!document.querySelector('[data-ui="menu-button"]') || (l && l.getAttribute('data-state') !== 'done')) return;
      clearInterval(tidy);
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
