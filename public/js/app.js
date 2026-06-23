// Butikslogik: ladda produkter, hantera varukorg och kassa.
const kr = (n) => n.toLocaleString('sv-SE') + ' kr';
const $ = (id) => document.getElementById(id);
let products = [];
let cart = JSON.parse(localStorage.getItem('sulan_cart') || '[]');
const selectedSize = {}; // productId -> size

function saveCart() {
  localStorage.setItem('sulan_cart', JSON.stringify(cart));
  $('cartCount').textContent = cart.reduce((s, i) => s + i.qty, 0);
}

async function load() {
  const res = await fetch('/api/products');
  products = await res.json();
  renderGrid();
  saveCart();
}

function renderGrid() {
  $('grid').innerHTML = products.map((p) => `
    <div class="card">
      <div class="thumb" style="color:${p.accent}">${p.image}</div>
      <div class="body">
        <div class="brand">${p.brand}</div>
        <div class="model">${p.model}</div>
        <div class="desc">${p.description}</div>
        <div class="price-row">
          <span class="our">${kr(p.ourPrice)}</span>
          <span class="market">${kr(p.marketPrice)}</span>
          <span class="save">−${kr(p.savings)}</span>
        </div>
        <div class="sizes" data-pid="${p.id}">
          ${p.sizes.map((s) => `<button class="size" data-size="${s}">${s}</button>`).join('')}
        </div>
        <button class="btn" data-add="${p.id}">Lägg i varukorg</button>
      </div>
    </div>`).join('');

  document.querySelectorAll('.sizes').forEach((row) => {
    row.addEventListener('click', (e) => {
      if (!e.target.dataset.size) return;
      const pid = row.dataset.pid;
      row.querySelectorAll('.size').forEach((b) => b.classList.remove('active'));
      e.target.classList.add('active');
      selectedSize[pid] = Number(e.target.dataset.size);
    });
  });
  document.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => addToCart(btn.dataset.add));
  });
}

function addToCart(pid) {
  const size = selectedSize[pid];
  if (!size) { alert('Välj en storlek först'); return; }
  const p = products.find((x) => x.id === pid);
  const existing = cart.find((i) => i.productId === pid && i.size === size);
  if (existing) existing.qty++;
  else cart.push({ productId: pid, size, qty: 1, model: p.model, image: p.image, ourPrice: p.ourPrice });
  saveCart();
  openDrawer();
  renderCart();
}

function renderCart() {
  if (cart.length === 0) {
    $('cartItems').innerHTML = '<div class="empty">Varukorgen är tom.</div>';
    $('cartFoot').innerHTML = '';
    return;
  }
  $('cartItems').innerHTML = cart.map((i, idx) => `
    <div class="line-item">
      <div class="emoji">${i.image}</div>
      <div class="meta">
        <div>${i.model}</div>
        <div class="muted">Storlek ${i.size} · ${i.qty} st · ${kr(i.ourPrice)}</div>
        <button class="rm" data-rm="${idx}">Ta bort</button>
      </div>
      <div>${kr(i.ourPrice * i.qty)}</div>
    </div>`).join('');

  const total = cart.reduce((s, i) => s + i.ourPrice * i.qty, 0);
  $('cartFoot').innerHTML = `
    <div class="total-row"><span>Totalt</span><b>${kr(total)}</b></div>
    <form id="checkoutForm">
      <div class="field"><label>Namn *</label><input name="name" required></div>
      <div class="field"><label>E-post *</label><input name="email" type="email" required></div>
      <div class="field"><label>Telefon</label><input name="phone"></div>
      <div class="field"><label>Leveransadress *</label><textarea name="address" rows="2" required></textarea></div>
      <button class="btn" type="submit">Skicka beställning</button>
      <p class="muted" style="margin:10px 0 0">Ingen betalning i demon. Vi beställer hos leverantör när din order kommit in.</p>
    </form>`;

  document.querySelectorAll('[data-rm]').forEach((b) => {
    b.addEventListener('click', () => { cart.splice(Number(b.dataset.rm), 1); saveCart(); renderCart(); });
  });
  $('checkoutForm').addEventListener('submit', checkout);
}

async function checkout(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const customer = Object.fromEntries(fd.entries());
  const items = cart.map((i) => ({ productId: i.productId, size: i.size, qty: i.qty }));
  const btn = e.target.querySelector('button');
  btn.disabled = true; btn.textContent = 'Skickar…';
  try {
    const res = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, customer })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Något gick fel');
    cart = []; saveCart();
    $('cartItems').innerHTML = `
      <div class="confirm">
        <div class="check">✅</div>
        <h3>Tack, ${customer.name.split(' ')[0]}!</h3>
        <p>Din beställning är mottagen. Vi lägger nu en order hos vår leverantör.</p>
        <p>Ordernummer: <code>${data.id}</code></p>
        <p class="muted">Beräknad leverans: ca ${data.estimatedDays} dagar. Bekräftelse skickas till din e-post.</p>
      </div>`;
    $('cartFoot').innerHTML = '<button class="btn secondary" onclick="location.reload()">Handla mer</button>';
  } catch (err) {
    alert(err.message);
    btn.disabled = false; btn.textContent = 'Skicka beställning';
  }
}

function openDrawer() { $('drawer').classList.add('open'); $('overlay').classList.add('open'); renderCart(); }
function closeDrawer() { $('drawer').classList.remove('open'); $('overlay').classList.remove('open'); }
$('openCart').addEventListener('click', openDrawer);
$('overlay').addEventListener('click', closeDrawer);

load();
