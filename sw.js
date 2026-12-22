/* Service worker: lưu giao diện trên điện thoại để mở là hiện (kể cả khi mất mạng). Dữ liệu gọi máy chủ không lưu ở đây.
 * Giao diện mới tải từ máy chủ Apps Script được lưu ở bộ nhớ 'chi-tieu-latest' (./__shell) và dùng nếu mới bằng hoặc hơn bản trên GitHub. */
const BUILT = '2026-12-22.7';
const CACHE = 'chi-tieu-' + BUILT, LATEST = 'chi-tieu-latest';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
function verCmp(a, b) {
  const x = String(a || '').split(/[^0-9]+/).map(Number), y = String(b || '').split(/[^0-9]+/).map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });   // reload: bỏ qua bộ đệm trình duyệt/GitHub, lấy đúng bản mới
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== LATEST).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function fromStatic(req, key) {
  return caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true }).then(hit => {
    const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r && r.ok) c.put(key, r.clone()); return r; }).catch(() => hit);
    return hit || net;                                                          // có sẵn thì hiện ngay, bản mới tải ngầm cho lần sau
  }));
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;          // máy chủ Apps Script: đi thẳng mạng
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(LATEST).then(c => c.match('./__shell')).then(r =>
      r && verCmp(r.headers.get('X-Ver'), BUILT) >= 0 ? r : fromStatic(req, './index.html')).catch(() => fromStatic(req, './index.html')));
    return;
  }
  e.respondWith(fromStatic(req, req));
});
