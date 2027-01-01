// The service worker of the Empire beta, littlecity.io/empire/sw.js (tools/build-empire-beta.mjs writes BUILD, KEEP and FILES before it;
// ./start.js registers it once the game is up). It keeps the game's own files: their names change with what is in them, so one that
// is here never has to be asked for again. (2027-01-01: on lines that stall, in China, asking after files the browser already had
// took a player 60 to 190 s, visit after visit.)
//
// It answers for /empire/assets/ only. The page itself always comes from the site, so a new build is always seen; the live game at /
// is outside its scope; it has no hand in saves (they are not files). Whatever fails here, the browser fetches as if it were not there.
/* global self, caches, clients, Response, URL, fetch, BUILD, KEEP, FILES */
var STORE = 'empire:files', BUILDS = '/empire/builds.json';
var ours = function (url) {
  var u = new URL(url);
  return u.origin === self.location.origin && /^\/empire\/assets\/[^/]+-[\w-]{8}\.\w+$/.test(u.pathname) ? u.pathname : null;
};

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((KEEP ? prune() : caches.delete(STORE).then(function () { return self.registration.unregister(); })).catch(function () { /* next time */ }).then(function () { return clients.claim(); }));
});

/** Only this build's files and the one's before it stay (a page opened before this one still asks for those). */
function prune() {
  return caches.open(STORE).then(function (store) {
    return store.match(BUILDS).then(function (r) { return r ? r.json() : []; }).catch(function () { return []; }).then(function (builds) {
      if (!builds[0] || builds[0].build !== BUILD) builds = [{ build: BUILD, files: FILES }].concat(builds.slice(0, 1));
      var stay = {};
      builds.forEach(function (b) { b.files.forEach(function (f) { stay['/empire/assets/' + f] = true; }); });
      return store.keys().then(function (all) {
        return Promise.all(all.map(function (q) { var p = new URL(q.url).pathname; return p === BUILDS || stay[p] ? null : store.delete(q); }));
      }).then(function () { return store.put(BUILDS, new Response(JSON.stringify(builds))); });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var q = e.request, path = KEEP && q.method === 'GET' && !q.headers.has('range') && ours(q.url);
  if (!path) return;
  var fromSite = function () {
    return fetch(q).then(function (r) {
      if (r.status === 200 && r.type === 'basic') {
        var copy = r.clone();
        e.waitUntil(caches.open(STORE).then(function (s) { return s.put(path, copy); }).catch(function () { /* no room, or cut short: not kept */ }));
      }
      return r;
    });
  };
  if (q.cache === 'reload' || q.cache === 'no-store') return e.respondWith(fromSite());
  e.respondWith(caches.open(STORE).then(function (s) { return s.match(path); }).catch(function () { return undefined; }).then(function (had) { return had || fromSite(); }));
});

/** The files the page had before this was here: out of the browser's own store where they still are, one after another. */
self.addEventListener('message', function (e) {
  if (!KEEP || !e.data || !e.data.keep) return;
  var want = e.data.keep.map(ours).filter(Boolean);
  e.waitUntil(caches.open(STORE).then(function (s) {
    return want.reduce(function (soon, path) {
      return soon.then(function () { return s.match(path); }).then(function (had) {
        if (had) return;
        return fetch(path, { cache: 'force-cache' }).then(function (r) { if (r.status === 200) return s.put(path, r); });
      }).catch(function () { /* this one next time */ });
    }, Promise.resolve());
  }));
});
