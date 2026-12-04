// Shared page-cache logic (imported by sw-forms.js and firebase-messaging-sw.js).
// Pages + logo open INSTANTLY from the phone's copy (no waiting for a weak network); a fresh copy is
// fetched in the background and used from the next opening on.
var PAGE_CACHE = 'diesel-pages-v2';
var PAGE_SHELL = ['/calling-form.html', '/office-form.html', '/manager-approval.html',
                  '/diesel-dispense.html', '/index.html', '/logo.png'];

self.addEventListener('install', function(event) {
  self.skipWaiting();
  event.waitUntil(caches.open(PAGE_CACHE).then(function(cache) {
    return Promise.all(PAGE_SHELL.map(function(u) { return cache.add(u).catch(function() {}); }));
  }));
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.filter(function(k) { return k.indexOf('diesel-pages-') === 0 && k !== PAGE_CACHE; })
        .map(function(k) { return caches.delete(k); }));
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!(req.mode === 'navigate' || /\.(html|png)$/i.test(url.pathname))) return;
  if (req.cache === 'no-store') return; // explicit "give me the live file"
  event.respondWith(cacheFirst_(event, req));
});

function cacheFirst_(event, req) {
  return caches.open(PAGE_CACHE).then(function(cache) {
    return cache.match(req, { ignoreSearch: true }).then(function(hit) {
      var fresh = fetch(req).then(function(res) {
        if (res && res.ok) return cache.put(req, res.clone()).then(function() { return res; });
        return res;
      });
      if (hit) { event.waitUntil(fresh.catch(function() {})); return hit; }
      return fresh;
    });
  });
}
