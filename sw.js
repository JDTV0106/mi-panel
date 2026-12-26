// Keeps the last copy for when there is no signal. It only ever holds the encrypted page.
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open("panel").then(function (c) { return c.addAll(["./", "page.bin"]); }));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url), name = url.pathname.split("/").pop();
  if (e.request.method !== "GET" || url.origin !== location.origin || (name !== "" && name !== "page.bin")) return;
  var kept = name || "./";
  e.respondWith((async function () {
    var box = await caches.open("panel"), old = await box.match(kept);
    try {
      // weak signal counts as none when I have a copy
      var got = await fetch(name ? "page.bin?t=" + Date.now() : e.request, { cache: "no-store", signal: old ? AbortSignal.timeout(6000) : undefined });
      if (!got.ok) throw new Error();
      await box.put(kept, got.clone());
      return got;
    } catch (problem) { return old || Response.error(); }
  })());
});
