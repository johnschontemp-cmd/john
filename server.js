// Sulan – beställningsplattform för premiumskor (dropship-modell).
// Noll externa beroenden: bara Node:s inbyggda moduler. Starta med `node server.js`.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { products as seedProducts } from './data/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
// Enkel admin-spärr för demo. Sätt ADMIN_TOKEN i miljön i skarpt läge.
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'sulan-admin';
const DB_PATH = path.join(__dirname, 'data', 'db.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

// --- Enkel JSON-baserad datalagring (räcker för MVP, inga native-beroenden) ---
function loadDb() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    const db = { products: seedProducts, orders: [] };
    saveDb(db);
    return db;
  }
}
function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}
let db = loadDb();

// Orderns livscykel i dropship-flödet.
const STATUSES = [
  'NY',                    // Kundens beställning mottagen
  'BESTÄLLD_HOS_LEVERANTÖR',// Vi har lagt order hos leverantör
  'SKICKAD',               // På väg till kund
  'LEVERERAD',             // Klart
  'AVBRUTEN'               // Avbruten / återbetald
];

// --- Hjälpare ---
function send(res, status, data, headers = {}) {
  const body = typeof data === 'string' ? data : JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': typeof data === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    ...headers
  });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1e6) reject(new Error('Body för stor'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('Ogiltig JSON')); }
    });
    req.on('error', reject);
  });
}
function isAdmin(req) {
  const auth = req.headers['authorization'] || '';
  return auth === `Bearer ${ADMIN_TOKEN}`;
}
function publicProduct(p) {
  // Dölj inköpspris och marginal för kundvyn.
  const { supplierCost, ...rest } = p;
  return { ...rest, savings: p.marketPrice - p.ourPrice };
}

// --- API-hanterare ---
async function handleApi(req, res, url) {
  const { pathname } = url;
  const parts = pathname.split('/').filter(Boolean); // ['api', ...]

  // GET /api/products
  if (req.method === 'GET' && pathname === '/api/products') {
    return send(res, 200, db.products.map(publicProduct));
  }

  // GET /api/products/:id
  if (req.method === 'GET' && parts[1] === 'products' && parts[2]) {
    const p = db.products.find((x) => x.id === parts[2]);
    if (!p) return send(res, 404, { error: 'Skon hittades inte' });
    return send(res, 200, publicProduct(p));
  }

  // POST /api/orders  -> kund lägger beställning
  if (req.method === 'POST' && pathname === '/api/orders') {
    const body = await readBody(req);
    const { items, customer } = body;
    if (!Array.isArray(items) || items.length === 0) {
      return send(res, 400, { error: 'Inga produkter i beställningen' });
    }
    if (!customer?.name || !customer?.email || !customer?.address) {
      return send(res, 400, { error: 'Namn, e-post och adress krävs' });
    }
    const lines = [];
    for (const item of items) {
      const p = db.products.find((x) => x.id === item.productId);
      if (!p) return send(res, 400, { error: `Okänd produkt: ${item.productId}` });
      const qty = Math.max(1, parseInt(item.qty, 10) || 1);
      if (!p.sizes.includes(Number(item.size))) {
        return send(res, 400, { error: `Storlek ${item.size} saknas för ${p.model}` });
      }
      lines.push({
        productId: p.id,
        model: p.model,
        brand: p.brand,
        size: Number(item.size),
        qty,
        // Prislås vid ordertillfället.
        ourPrice: p.ourPrice,
        marketPrice: p.marketPrice,
        supplierCost: p.supplierCost,
        leadTimeDays: p.leadTimeDays
      });
    }
    const total = lines.reduce((s, l) => s + l.ourPrice * l.qty, 0);
    const supplierTotal = lines.reduce((s, l) => s + l.supplierCost * l.qty, 0);
    const order = {
      id: 'SUL-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
      createdAt: new Date().toISOString(),
      status: 'NY',
      customer: {
        name: String(customer.name).trim(),
        email: String(customer.email).trim(),
        phone: customer.phone ? String(customer.phone).trim() : '',
        address: String(customer.address).trim()
      },
      lines,
      total,
      supplierTotal,
      margin: total - supplierTotal,
      history: [{ status: 'NY', at: new Date().toISOString() }]
    };
    db.orders.unshift(order);
    saveDb(db);
    // Kunden får orderbekräftelse utan inköpsdata.
    return send(res, 201, {
      id: order.id,
      status: order.status,
      total: order.total,
      estimatedDays: Math.max(...lines.map((l) => l.leadTimeDays)),
      lines: order.lines.map(({ supplierCost, ...l }) => l)
    });
  }

  // GET /api/orders/:id -> kund spårar sin order (utan inköpsdata)
  if (req.method === 'GET' && parts[1] === 'orders' && parts[2] && !isAdmin(req)) {
    const o = db.orders.find((x) => x.id === parts[2]);
    if (!o) return send(res, 404, { error: 'Order hittades inte' });
    return send(res, 200, {
      id: o.id, status: o.status, createdAt: o.createdAt, total: o.total,
      lines: o.lines.map(({ supplierCost, marketPrice, ...l }) => l),
      history: o.history
    });
  }

  // ----- Admin-routes (kräver Bearer-token) -----
  if (parts[1] === 'admin' || (parts[1] === 'orders' && isAdmin(req))) {
    if (!isAdmin(req)) return send(res, 401, { error: 'Ej behörig' });

    // GET /api/admin/orders
    if (req.method === 'GET' && pathname === '/api/admin/orders') {
      return send(res, 200, db.orders);
    }
    // GET /api/admin/stats
    if (req.method === 'GET' && pathname === '/api/admin/stats') {
      const active = db.orders.filter((o) => !['LEVERERAD', 'AVBRUTEN'].includes(o.status));
      const revenue = db.orders.filter((o) => o.status !== 'AVBRUTEN').reduce((s, o) => s + o.total, 0);
      const margin = db.orders.filter((o) => o.status !== 'AVBRUTEN').reduce((s, o) => s + o.margin, 0);
      return send(res, 200, {
        totalOrders: db.orders.length,
        activeOrders: active.length,
        toPurchase: db.orders.filter((o) => o.status === 'NY').length,
        revenue, margin
      });
    }
    // PATCH /api/admin/orders/:id  {status}
    if (req.method === 'PATCH' && parts[2] === 'orders' && parts[3]) {
      const o = db.orders.find((x) => x.id === parts[3]);
      if (!o) return send(res, 404, { error: 'Order hittades inte' });
      const body = await readBody(req);
      if (!STATUSES.includes(body.status)) {
        return send(res, 400, { error: 'Ogiltig status' });
      }
      o.status = body.status;
      o.history.push({ status: body.status, at: new Date().toISOString() });
      saveDb(db);
      return send(res, 200, o);
    }
  }

  return send(res, 404, { error: 'Okänd endpoint' });
}

// --- Statiska filer ---
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};
function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(PUBLIC_DIR, path.normalize(rel));
  if (!filePath.startsWith(PUBLIC_DIR)) return send(res, 403, 'Förbjudet');
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // SPA-fallback för okända vägar.
      return fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (e2, html) => {
        if (e2) return send(res, 404, 'Hittades inte');
        send(res, 200, html.toString(), { 'Content-Type': MIME['.html'] });
      });
    }
    send(res, 200, data.toString(), { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    return serveStatic(req, res, url.pathname);
  } catch (err) {
    send(res, 400, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`\n  Sulan körs på http://localhost:${PORT}`);
  console.log(`  Butik:  http://localhost:${PORT}/`);
  console.log(`  Admin:  http://localhost:${PORT}/admin.html  (token: ${ADMIN_TOKEN})\n`);
});
