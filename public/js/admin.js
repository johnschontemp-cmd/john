// Admin: hantera inkommande beställningar genom dropship-flödet.
const kr = (n) => (n || 0).toLocaleString('sv-SE') + ' kr';
const $ = (id) => document.getElementById(id);
let token = localStorage.getItem('sulan_token') || '';

const NEXT = {
  'NY': { status: 'BESTÄLLD_HOS_LEVERANTÖR', label: '📦 Beställd hos leverantör' },
  'BESTÄLLD_HOS_LEVERANTÖR': { status: 'SKICKAD', label: '🚚 Markera som skickad' },
  'SKICKAD': { status: 'LEVERERAD', label: '✅ Markera som levererad' }
};

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', ...(opts.headers || {}) }
  });
  if (res.status === 401) throw new Error('unauthorized');
  return res.json();
}

async function login() {
  token = $('token').value.trim();
  try {
    await api('/api/admin/stats');
    localStorage.setItem('sulan_token', token);
    showPanel();
  } catch {
    $('loginErr').textContent = 'Fel token.';
  }
}

function showPanel() {
  $('loginBox').style.display = 'none';
  $('panel').style.display = 'block';
  $('logout').style.display = 'inline';
  refresh();
}

async function refresh() {
  const [stats, orders] = await Promise.all([
    api('/api/admin/stats'),
    api('/api/admin/orders')
  ]);
  $('stats').innerHTML = `
    <div class="stat"><div class="k">Att beställa (NYA)</div><div class="v" style="color:var(--info)">${stats.toPurchase}</div></div>
    <div class="stat"><div class="k">Aktiva ordrar</div><div class="v">${stats.activeOrders}</div></div>
    <div class="stat"><div class="k">Totalt antal ordrar</div><div class="v">${stats.totalOrders}</div></div>
    <div class="stat"><div class="k">Omsättning</div><div class="v money">${kr(stats.revenue)}</div></div>
    <div class="stat"><div class="k">Marginal</div><div class="v margin">${kr(stats.margin)}</div></div>`;

  if (orders.length === 0) {
    $('orders').innerHTML = '<p class="muted">Inga beställningar ännu.</p>';
    return;
  }
  $('orders').innerHTML = orders.map(renderOrder).join('');
  document.querySelectorAll('[data-advance]').forEach((b) => {
    b.addEventListener('click', () => advance(b.dataset.id, b.dataset.advance));
  });
  document.querySelectorAll('[data-cancel]').forEach((b) => {
    b.addEventListener('click', () => { if (confirm('Avbryta ordern?')) advance(b.dataset.cancel, 'AVBRUTEN'); });
  });
}

function renderOrder(o) {
  const next = NEXT[o.status];
  const lines = o.lines.map((l) =>
    `${l.qty}× ${l.model} (str ${l.size}) – inköp ${kr(l.supplierCost)} / sälj ${kr(l.ourPrice)}`
  ).join('<br>');
  const date = new Date(o.createdAt).toLocaleString('sv-SE');
  return `
    <div class="order">
      <h4>${o.id} <span class="tag ${o.status}">${o.status.replaceAll('_', ' ')}</span></h4>
      <div class="meta-row">
        <span>📅 ${date}</span>
        <span>👤 ${o.customer.name}</span>
        <span>✉️ ${o.customer.email}</span>
        ${o.customer.phone ? `<span>📞 ${o.customer.phone}</span>` : ''}
      </div>
      <div class="meta-row"><span>📍 ${o.customer.address}</span></div>
      <div class="lines">${lines}</div>
      <div class="meta-row">
        <span>Kund betalar: <b class="money">${kr(o.total)}</b></span>
        <span>Vårt inköp: ${kr(o.supplierTotal)}</span>
        <span>Marginal: <b class="margin">${kr(o.margin)}</b></span>
      </div>
      <div class="actions">
        ${next ? `<button class="btn" data-advance="${next.status}" data-id="${o.id}">${next.label}</button>` : ''}
        ${!['LEVERERAD', 'AVBRUTEN'].includes(o.status) ? `<button class="btn secondary" data-cancel="${o.id}">Avbryt</button>` : ''}
      </div>
    </div>`;
}

async function advance(id, status) {
  await api(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
  refresh();
}

$('loginBtn').addEventListener('click', login);
$('token').addEventListener('keydown', (e) => { if (e.key === 'Enter') login(); });
$('logout').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.removeItem('sulan_token'); location.reload();
});

if (token) {
  api('/api/admin/stats').then(showPanel).catch(() => localStorage.removeItem('sulan_token'));
}
