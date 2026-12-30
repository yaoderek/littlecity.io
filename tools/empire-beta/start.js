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
    return;
  }
  var words = {
    en: ['The Empire beta runs on Windows computers only for now.', 'Back to Little City'],
    zh: ['帝国测试版目前只能在 Windows 电脑上运行。', '返回 Little City'],
    es: ['La beta de Imperio solo funciona en ordenadores con Windows por ahora.', 'Volver a Little City'],
    fr: ['Pour l’instant, la bêta d’Empire ne fonctionne que sur les ordinateurs Windows.', 'Retour à Little City'],
    pt: ['Por enquanto, o beta do Império só funciona em computadores com Windows.', 'Voltar a Little City'],
    ja: ['帝国ベータ版は、今のところ Windows パソコンでのみ遊べます。', 'Little City に戻る'],
    ko: ['제국 베타는 아직 Windows 컴퓨터에서만 할 수 있어요.', 'Little City로 돌아가기'],
    de: ['Die Imperium-Beta läuft vorerst nur auf Windows-Computern.', 'Zurück zu Little City'],
    tr: ['İmparatorluk betası şimdilik yalnızca Windows bilgisayarlarda çalışıyor.', 'Little City’ye dön'],
  }[(document.documentElement.lang || 'en').slice(0, 2)];
  var line = document.querySelector('.lc-loading-line'), a = document.createElement('a');
  line.textContent = words[0];
  a.textContent = words[1]; a.href = '/'; a.className = 'lc-loading-line';
  a.style.cssText = 'pointer-events:auto;color:inherit;opacity:1';
  line.parentNode.appendChild(a);
  document.querySelector('.lc-loading').setAttribute('data-state', 'shut');
})(lcParts);
