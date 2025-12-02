const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const WEBHOOK_URL = 'https://webhooks.evolutta.com.br/webhook/47e3b94a-a6e9-4266-bfd7-f7d4bc2c0ffb';
const PORT = process.env.PORT || 3000;

function sendJson(res, status, obj) {
  const data = Buffer.from(JSON.stringify(obj));
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(data);
}

function parseBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const ct = req.headers['content-type'] || '';
      if (ct.includes('application/json')) {
        try { resolve(JSON.parse(raw)); } catch { resolve({}); }
      } else if (ct.includes('application/x-www-form-urlencoded')) {
        const obj = {};
        raw.split('&').forEach(kv => {
          const [k, v] = kv.split('=');
          if (k) obj[decodeURIComponent(k)] = decodeURIComponent(v || '');
        });
        resolve(obj);
      } else {
        resolve({});
      }
    });
  });
}

function serveStatic(req, res) {
  const reqPath = req.url === '/' ? '/index.html' : req.url;
  const filePath = path.join(__dirname, 'public', path.normalize(decodeURIComponent(reqPath)).replace(/^\/+/, ''));
  if (!filePath.startsWith(path.join(__dirname, 'public'))) { res.writeHead(404); res.end(); return; }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    const ext = path.extname(filePath).toLowerCase();
    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

function forwardToWebhook(payload) {
  return new Promise((resolve, reject) => {
    const u = new URL(WEBHOOK_URL);
    const req = https.request({ hostname: u.hostname, path: u.pathname + u.search, method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' } }, (resp) => {
      const chunks = [];
      resp.on('data', (c) => chunks.push(c));
      resp.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        const ct = resp.headers['content-type'] || '';
        if (ct.includes('application/json')) {
          try { resolve({ status: resp.statusCode, body: JSON.parse(text) }); } catch { resolve({ status: resp.statusCode, body: { raw: text } }); }
        } else {
          resolve({ status: resp.statusCode, body: { raw: text } });
        }
      });
    });
    req.on('error', reject);
    req.write(JSON.stringify(payload));
    req.end();
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
    res.end();
    return;
  }
  if (req.method === 'POST' && req.url === '/api/message') {
    const body = await parseBody(req);
    const message = (body && body.message) || '';
    const sessionId = (body && body.session_id) || '';
    if (!message || !sessionId) { sendJson(res, 400, { ok: false, error: 'message e session_id são obrigatórios' }); return; }
    try {
      const result = await forwardToWebhook({ message, session_id: sessionId });
      sendJson(res, 200, { ok: true, status: result.status, data: result.body });
    } catch (e) {
      sendJson(res, 500, { ok: false, error: 'Falha ao chamar webhook' });
    }
    return;
  }
  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, { ok: true });
    return;
  }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`Servidor iniciado em http://localhost:${PORT}`);
});

