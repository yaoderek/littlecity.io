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
    var first = parts.preload.concat(parts.main, parts.more, parts.langs[lang], parts.world);
    first = first.filter(function (f, i) { return first.indexOf(f) === i; });
    try { performance.setResourceTimingBufferSize(1000); } catch (e) { /* 250 of them, then */ }
    var worldHas = 0, worldGone = false;
    /** One file, read to its end. No byte of it for 25 s is a failure: a line that died says nothing by itself. */
    var fetched = function (href, how, heard) {
      return new Promise(function (ok, no) {
        var stop = window.AbortController ? new AbortController() : null, quiet = 0;
        var end = function (then, x) { clearTimeout(quiet); then(x); };
        var alive = function () { clearTimeout(quiet); quiet = setTimeout(function () { if (stop) stop.abort(); no(new Error('no answer')); }, 25000); };
        alive();
        fetch(href, { cache: how, signal: stop ? stop.signal : undefined }).then(function (r) {
          if (!r.ok) throw Object.assign(new Error('answer ' + r.status), { status: r.status });
          if (!r.body || !r.body.getReader) return r.arrayBuffer().then(function (b) { end(ok, b); });
          var from = r.body.getReader(), got = [], size = 0;
          var next = function () {
            return from.read().then(function (part) {
              if (part.done) {
                var all = new Uint8Array(size), at = 0;
                got.forEach(function (g) { all.set(g, at); at += g.length; });
                return end(ok, all.buffer);
              }
              alive();
              got.push(part.value);
              size += part.value.length;
              if (heard) heard(size);
              return next();
            });
          };
          return next();
        }).catch(function (e) { end(no, e); });
      });
    };
    /** The same, asked for again when it fails (a second later, then two, four …). A file that is not there is not asked for again. */
    var surely = function (href, times, how, heard) {
      return fetched(href, how, heard).catch(function (e) {
        if (times < 2 || e.status === 404) throw e;
        return new Promise(function (go) { setTimeout(go, 1000 * Math.pow(2, 5 - Math.min(5, times))); }).then(function () { return surely(href, times - 1, how, heard); });
      });
    };
    // The world is only a help: without it (null) the game makes its own, in seconds. So nobody waits for it once the code is here: not
    // when nothing of it came for 4 s, nor when the rest would take over 10 s. (2026-12-31: on lines that stall, in China, it was waited
    // for 80 to 100 s.)
    if (parts.world && window.fetch) parts.worldSoon = new Promise(function (ok) {
      var asked = performance.now(), had = 0, quiet = 0, watch = setInterval(function () {
        quiet = worldHas > had ? 0 : quiet + 1;
        had = worldHas;
        if (here < first.length - 1) return;
        var left = had ? (parts.worldSize - had) * (performance.now() - asked) / had : Infinity;
        if (quiet >= 4 || (quiet > 0 && left > 10000)) give(null);
      }, 1000);
      var give = function (b) {
        if (!b) worldGone = true;
        clearInterval(watch);
        ok(b);
      };
      surely(parts.world, 2, 'default', function (n) { worldHas = n; }).then(give, function () { give(null); });
    });
    // How long it took to be up, or that the player left before it was: one event a visit, `empire_loaded` {seconds, up, broke, and `spent`}.
    var since = Date.now(), told = false, broke = '', up = 0, drawn = null;
    // Where the time went: whole seconds since the page was asked for, null for what had not come yet. `page`: this script ran. `fetched`:
    // the last of the game's files (code, styles, its world) that came before it `ran`: all its code had, and the first frame was asked
    // for. `framed`: that frame was worked through. `drawn`: the loading drawing had given way to the first picture (a new Empire's film
    // may play before the game under it is up: `up` and `seconds` are the game's). `files`, `kb`: those
    // files, and what of them came over the line (0: kept from a visit before).
    // `hidden`: seconds the page lay behind another (nothing is drawn there). `tries`: how often it had begun again by itself (`rescue`).
    var whole = function (ms) { return ms === null ? null : Math.round(ms / 1000); };
    var began = performance.now(), hiddenFor = 0, hiddenAt = document.hidden ? 0 : null;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) hiddenAt = performance.now();
      else if (hiddenAt !== null) { hiddenFor += performance.now() - hiddenAt; hiddenAt = null; }
    });
    // The files are kept here for her next visit (./keep.js), once the game is up. `kept`: this visit had them from there.
    var keeper = navigator.serviceWorker, kept = !!(keeper && keeper.controller);
    var keep = function () {
      if (!keeper) return;
      if (!parts.keep) return void keeper.getRegistration('/empire/').then(function (r) { if (r) r.unregister(); }).catch(function () { /* none */ });
      var had = function (worker) { worker.postMessage({ keep: performance.getEntriesByType('resource').map(function (e) { return e.name; }) }); };
      // (And once more as it takes the page over: what was asked for between the two went past it.)
      if (!keeper.controller) keeper.addEventListener('controllerchange', function () { if (keeper.controller) had(keeper.controller); });
      keeper.register('/empire/sw.js', { scope: '/empire/' }).then(function () { return keeper.ready; }).then(function (r) {
        had(r.active);
        // (And what was still on its way then: on a slow computer the map's worker was.)
        setTimeout(function () { if (r.active) had(r.active); }, 30000);
      }).catch(function () { /* fetched next time, as ever */ });
    };
    var TRIES = 'lc:empire-beta.tries', tries = 0;
    try { tries = Number(sessionStorage.getItem(TRIES)) || 0; } catch (e) { /* the first, then */ }
    var mark = function (name) { var m = performance.getEntriesByName('lc:' + name)[0]; return m ? m.startTime : null; };
    var spent = parts.spent = function () {
      var ran = mark('asked'), last = null, files = 0, bytes = 0;
      performance.getEntriesByType('resource').forEach(function (r) {
        if (!/\/empire\/assets\/[^?]*\.(js|css)$|\/world-[^/]*\.bin$/.test(r.name) || !r.responseEnd || (ran !== null && r.responseEnd > ran)) return;
        files++;
        bytes += r.transferSize || 0;
        last = Math.max(last || 0, r.responseEnd);
      });
      return { page: whole(began), fetched: whole(last), ran: whole(ran), framed: whole(mark('first-frame')), drawn: whole(drawn), hidden: whole(hiddenFor + (hiddenAt === null ? 0 : performance.now() - hiddenAt)), files: files, kb: Math.round(bytes / 1024) };
    };
    var tell = function () {
      if (told || !parts.tell.key || navigator.webdriver || navigator.doNotTrack === '1' || /[?&]analytics=off/.test(location.search)) return;
      told = true;
      var who = null, went = {};
      try { who = JSON.parse(localStorage.getItem('ph_' + parts.tell.key + '_posthog')).distinct_id; } catch (e) { /* not known here yet */ }
      try { went = spent(); } catch (e) { /* the rest is told all the same */ }
      navigator.sendBeacon(parts.tell.host + '/i/v0/e/', JSON.stringify({
        api_key: parts.tell.key, event: 'empire_loaded', distinct_id: who || 'loading-' + since.toString(36) + '-' + Math.random().toString(36).slice(2),
        properties: { seconds: Math.round(((up || Date.now()) - since) / 1000), up: up > 0, broke: broke, page: went.page, fetched: went.fetched, ran: went.ran, framed: went.framed, drawn: went.drawn, hidden: went.hidden, tries: tries, kept: kept, files: went.files, kb: went.kb, known: !!who, mode: 'empire', build: parts.tell.build, lang: document.documentElement.lang, cores: navigator.hardwareConcurrency || 0, memory: navigator.deviceMemory || 0, $host: location.host, $pathname: location.pathname, $raw_user_agent: navigator.userAgent },
      }));
    };
    window.addEventListener('pagehide', tell);
    window.addEventListener('error', function (e) { if (!told && e.message) broke = String(e.message).slice(0, 200); });

    // What the player sees meanwhile: how much of the game has come, then a bar that goes on while it is made ready (it is moved by the
    // graphics card: the page itself is busy then). (2026-12-31: people left in front of a drawing that stood still.)
    var say = {
      en: ['Downloading the game… {n}%', 'Slow connection, still downloading… {n}%', 'The connection dropped. Trying again…', 'The game could not be downloaded. Check your connection and try again.', 'Try again'],
      zh: ['正在下载游戏… {n}%', '网络较慢，仍在下载… {n}%', '连接中断，正在重试…', '游戏下载失败。请检查网络后重试。', '重试'],
      es: ['Descargando el juego… {n}%', 'Conexión lenta, sigue descargando… {n}%', 'Se cortó la conexión. Reintentando…', 'No se pudo descargar el juego. Revisa tu conexión e inténtalo de nuevo.', 'Reintentar'],
      fr: ['Téléchargement du jeu… {n} %', 'Connexion lente, le téléchargement continue… {n} %', 'La connexion a été coupée. Nouvel essai…', 'Le jeu n’a pas pu être téléchargé. Vérifie ta connexion et réessaie.', 'Réessayer'],
      pt: ['Baixando o jogo… {n}%', 'Conexão lenta, ainda baixando… {n}%', 'A conexão caiu. Tentando de novo…', 'Não foi possível baixar o jogo. Verifique sua conexão e tente de novo.', 'Tentar de novo'],
      ja: ['ゲームをダウンロード中… {n}%', '接続が遅いですが、ダウンロードは続いています… {n}%', '接続が切れました。もう一度試しています…', 'ゲームをダウンロードできませんでした。接続を確認して、もう一度お試しください。', 'もう一度試す'],
      ko: ['게임을 내려받는 중… {n}%', '연결이 느리지만 계속 내려받고 있어요… {n}%', '연결이 끊겼어요. 다시 시도하는 중…', '게임을 내려받지 못했어요. 연결을 확인하고 다시 시도해 주세요.', '다시 시도'],
      de: ['Das Spiel wird heruntergeladen… {n} %', 'Langsame Verbindung, lädt noch… {n} %', 'Die Verbindung ist abgebrochen. Neuer Versuch…', 'Das Spiel konnte nicht heruntergeladen werden. Prüf deine Verbindung und versuch es noch einmal.', 'Noch einmal versuchen'],
      tr: ['Oyun indiriliyor… %{n}', 'Bağlantı yavaş, indirme sürüyor… %{n}', 'Bağlantı koptu. Yeniden deneniyor…', 'Oyun indirilemedi. Bağlantını kontrol edip yeniden dene.', 'Yeniden dene'],
    }[(document.documentElement.lang || 'en').slice(0, 2)];
    var loading = document.querySelector('.lc-loading'), text = loading.querySelector('.lc-loading-line'), drawing = text.textContent;
    var track = document.createElement('div'), bar = document.createElement('div'), retry = null;
    track.style.cssText = 'width:min(200px,60vw);height:4px;border-radius:2px;overflow:hidden;background:rgba(58,47,42,.14)';
    bar.style.cssText = 'height:100%;border-radius:2px;background:#3a2f2a;transform:scaleX(0);transform-origin:0 50%;transition:transform .5s ease-out;will-change:transform';
    track.appendChild(bar);
    loading.appendChild(track);
    var button = function (press) {
      if (retry) retry.remove();
      retry = document.createElement('button');
      retry.textContent = say[4];
      retry.className = 'lc-loading-line';
      retry.style.cssText = 'pointer-events:auto;cursor:pointer;opacity:1;color:#f2ede3;background:#3a2f2a;border:0;border-radius:999px;padding:10px 18px';
      retry.onclick = press;
      loading.appendChild(retry);
    };
    var again = function (n) {
      told = true;
      try { sessionStorage.setItem(TRIES, String(n)); } catch (e) { return void location.reload(); }
      location.reload();
    };
    // What of `first` is here, and its share of the whole. (Asked of the browser, not listened for: the page may be too busy to hear.)
    var here = 0, came = 0, still = 0, ready = false;
    var look = function () {
      var have = {}, n = 0, got = 0, all = 0;
      performance.getEntriesByType('resource').forEach(function (r) {
        if (r.responseEnd && !(r.responseStatus && r.responseStatus >= 400) && (r.responseStatus || r.decodedBodySize)) have[r.name.slice(location.origin.length)] = true;
      });
      first.forEach(function (f) {
        var size = parts.sizes[f] || 1;
        all += size;
        if (have[f] || (f === parts.world && worldGone)) { n++; got += size; } else if (f === parts.world) got += size * Math.min(1, worldHas / parts.worldSize);
      });
      still = got > came ? 0 : still + 1;
      here = n;
      came = got;
      return got / all;
    };
    var show = function () {
      if (loading.getAttribute('data-state') !== 'loading' || rescuing || ready) return;
      var share = look();
      if (here === first.length || mark('asked') !== null) {
        ready = true;
        if (retry) retry.remove();
        text.textContent = drawing;
        bar.style.transition = 'transform 20s cubic-bezier(.1,.6,.3,1)';
        bar.style.transform = 'scaleX(.97)';
        return;
      }
      bar.style.transform = 'scaleX(' + share * 0.7 + ')';
      text.textContent = say[performance.now() - began > 15000 ? 1 : 0].replace('{n}', Math.floor(share * 100));
      // Nothing for 6 s: something small is asked for. A browser finds out that a line is dead only when it uses it, and then opens another.
      if (still > 0 && still % 12 === 0 && window.fetch) fetch('/empire/first.json?' + still, { cache: 'no-store' }).catch(function () { /* so it is */ });
      // For 15 s: the player may begin again (what has come is kept). For half a minute: what is missing is asked for anew.
      if (still === 30) button(function () { again(tries); });
      if (still === 0 && retry) { retry.remove(); retry = null; }
      if (still >= 60) rescue('nothing came for half a minute', true);
    };
    // A file did not come. A page cannot ask for the same piece of code twice, so all of it is fetched here, each file as often as it takes,
    // into the browser's own store, and the page begins again with everything there. The page itself first: a newer beta may have
    // been published since, and the old one's files are gone.
    var rescuing = false, failed = false;
    var lost = function () {
      loading.setAttribute('data-state', 'failed');
      text.textContent = say[3];
      track.style.display = 'none';
      button(function () { again(0); });
      window.addEventListener('online', function () { again(0); });
    };
    var rescue = function (why, slow) {
      if (!slow) failed = true;
      if (rescuing || mark('asked') !== null) return;
      rescuing = true;
      broke = why;
      if (tries >= 3 || !window.fetch) return lost();
      loading.setAttribute('data-state', 'loading');
      text.textContent = say[2];
      if (retry) retry.remove();
      surely(location.pathname, 5, 'reload').then(function (page) {
        if (new TextDecoder().decode(page).indexOf(parts.main) < 0) return;
        var left = first.slice(), done = 0;
        var one = function () {
          var f = left.shift();
          if (!f) return;
          // (Begun again and still not whole: what is kept of it may be spoilt, so it is fetched past that.)
          return surely(f, 5, tries ? 'reload' : 'default').then(function () {
            bar.style.transform = 'scaleX(' + (++done / first.length) * 0.7 + ')';
            return one();
          });
        };
        return Promise.all([one(), one(), one(), one(), one(), one()]);
      }).then(function () {
        // (Only slow, and it has all come meanwhile: the page goes on as it is.)
        look();
        if (!failed && (mark('asked') !== null || here === first.length)) rescuing = false;
        else again(tries + 1);
      }, function () {
        if (mark('asked') === null) lost();
      });
    };
    s.onerror = function () { rescue('the game could not be fetched'); };
    var unfetched = function (e) {
      var said = String((e.payload || e.reason || e.error || e).message || e.message || '');
      if (/dynamically imported module|importing a module script|unable to preload|module script failed/i.test(said)) rescue(said.slice(0, 200));
    };
    ['vite:preloadError', 'unhandledrejection', 'error'].forEach(function (k) { window.addEventListener(k, unfetched); });
    // Once the game is up nothing reads `empire=1` again, and it goes out of the address (./head.js puts it back on a reload).
    var tidy = setInterval(function () {
      var l = document.querySelector('.lc-loading');
      if (l && !up) show();
      if (drawn === null && (!l || l.style.opacity === '0')) drawn = performance.now();
      if (up && drawn !== null) {
        clearInterval(tidy);
        tell();
        setTimeout(keep, 15000);
      }
      if (up || !document.querySelector('[data-ui="menu-button"]') || (l && l.getAttribute('data-state') !== 'done')) return;
      up = Date.now();
      try { sessionStorage.removeItem(TRIES); } catch (e) { /* none was kept */ }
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
