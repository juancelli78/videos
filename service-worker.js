var CACHE_NAME = "biblioteca-videos-v1";

var ARCHIVOS = [
  "./",
  "./index.html",
  "./estilos.css",
  "./app.js",
  "./manifest.json",
  "./iconos/icon-192.png",
  "./iconos/icon-512.png",
  "./iconos/apple-touch-icon.png",
  "./iconos/icon-512-maskable.png"
];

// Instalar y guardar los archivos básicos
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ARCHIVOS);
    })
  );

  self.skipWaiting();
});

// Activar y limpiar versiones anteriores
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );

  self.clients.claim();
});

// Consultar primero la red para la página principal.
// Los recursos locales pueden recuperarse de la caché.
self.addEventListener("fetch", function (event) {
  var request = event.request;
  var url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response.ok) {
            var copia = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put("./index.html", copia);
            });
          }
          return response;
        })
        .catch(function () {
          return caches.match("./index.html");
        })
    );

    return;
  }

  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached) return cached;

      return fetch(request).then(function (response) {
        if (response.ok) {
          var copia = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copia);
          });
        }
        return response;
      });
    })
  );
});
