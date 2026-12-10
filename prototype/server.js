/**
 * Минимальный статический сервер для прототипа (без зависимостей).
 * Раздаёт обе версии интерфейса и страницу выбора:
 *   /            -> выбор версии дизайна
 *   /v1/         -> классический светлый интерфейс
 *   /v2/         -> тёмная агентная консоль (Nexra-style)
 * Запуск: node server.js  ->  http://localhost:5173
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 5173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function send(res, code, type, payload) {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(payload);
}

http
  .createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const target = path.resolve(ROOT, rel);

    if (!target.startsWith(ROOT)) {
      send(res, 403, 'text/plain; charset=utf-8', 'Forbidden');
      return;
    }

    fs.stat(target, (err, stat) => {
      // каталог без завершающего слэша -> редирект на слэш; каталог -> index.html внутри
      let file = target;
      if (!err && stat.isDirectory()) {
        if (!urlPath.endsWith('/')) {
          res.writeHead(301, { Location: urlPath + '/' });
          res.end();
          return;
        }
        file = path.join(target, 'index.html');
      }

      fs.readFile(file, (readErr, buf) => {
        if (readErr) {
          send(res, 404, 'text/plain; charset=utf-8', '404 — ' + rel);
          return;
        }
        send(res, 200, MIME[path.extname(file)] || 'application/octet-stream', buf);
      });
    });
  })
  .listen(PORT, () => {
    console.log('Соавтор (прототип): http://localhost:' + PORT);
    console.log('  выбор версии: http://localhost:' + PORT + '/');
    console.log('  v1 (классика): http://localhost:' + PORT + '/v1/');
    console.log('  v2 (nexra):    http://localhost:' + PORT + '/v2/');
  });

