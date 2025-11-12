// app.js - frontend-only site logic
const CART_KEY = 'me_cart_v_final';
const ORDERS_KEY = 'me_orders_v_final';

// Utilities
function formatINR(n){ return Number(n).toLocaleString('en-IN'); }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function showToast(text, ms=1200){ const t=document.getElementById('toast'); if(!t) return; t.textContent = text; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'), ms); }

// Cart
function loadCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY) || '{}'); }catch(e){ return {}; } }
function saveCart(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
function addToCart(id, qty=1){
  const cart = loadCart();
  if(!cart[id]) cart[id] = {id, qty:0};
  cart[id].qty = Math.min(99, (cart[id].qty||0) + qty);
  saveCart(cart); renderCart(); updateCartBadge(); showToast('Added to cart');
}
function removeFromCart(id){ const cart = loadCart(); delete cart[id]; saveCart(cart); renderCart(); updateCartBadge(); showToast('Removed'); }
function changeQty(id, delta){ const cart = loadCart(); if(!cart[id]) return; cart[id].qty = Math.max(1, Math.min(99, cart[id].qty + delta)); saveCart(cart); renderCart(); updateCartBadge(); }
function clearCart(){ localStorage.removeItem(CART_KEY); renderCart(); updateCartBadge(); showToast('Cart cleared'); }

// Render product grid for index/products pages
function renderProductGrid(limit=10){
  const list = PRODUCTS.slice(0, limit);
  renderProductGridClient(list);
}
function renderProductGridClient(list){
  const container = document.getElementById('productGrid'); if(!container) return;
  container.innerHTML = '';
  list.forEach(p=>{
    const card = document.createElement('div'); card.className='card';
    card.innerHTML = `
      <img src="${p.img}" alt="${escapeHtml(p.name)}">
      <h3>${escapeHtml(p.name)}</h3>
      <div class="meta"><div>${escapeHtml(p.brand)}</div><div class="price">₹${formatINR(p.price)}</div></div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center">
        <div class="muted" style="font-size:13px">Free delivery</div>
        <div class="actions">
          <a class="btn btn-outline" href="product-detail.html?id=${p.id}">View</a>
          <button class="btn btn-primary" onclick="addToCart('${p.id}')">Add</button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
  const shown = document.getElementById('shownCount'); if(shown) shown.textContent = list.length;
  // populate brands list on brand page/filter
  const bf = document.getElementById('brandFilter');
  if(bf){
    const brands = Array.from(new Set(PRODUCTS.map(x=>x.brand))).sort();
    if(bf.options.length <= 1){
      brands.forEach(b=>{ const o=document.createElement('option'); o.value=b; o.textContent=b; bf.appendChild(o); });
    }
  }
  // brands page
  const brandsList = document.getElementById('brandsList');
  if(brandsList){
    const brands = Array.from(new Set(PRODUCTS.map(x=>x.brand))).sort();
    brands.forEach(b=>{
      const col = document.createElement('div'); col.className='card';
      col.innerHTML = `<h3>${escapeHtml(b)}</h3><p class="muted">Products: ${PRODUCTS.filter(p=>p.brand===b).length}</p><div style="margin-top:8px"><a class="btn btn-primary" href="products.html?brand=${encodeURIComponent(b)}">View</a></div>`;
      brandsList.appendChild(col);
    });
  }
}

// Product detail render
function renderProductDetail(){
  const q = new URLSearchParams(window.location.search);
  const id = q.get('id');
  if(!id) return;
  const p = PRODUCTS.find(x=>x.id === id);
  const cont = document.getElementById('productDetail');
  if(!cont) return;
  if(!p){ cont.textContent = 'Product not found'; return; }
  cont.innerHTML = `
    <div style="display:flex;gap:18px;align-items:flex-start">
      <div><img src="${p.img}" alt="${escapeHtml(p.name)}" style="width:420px;max-width:100%;border-radius:12px"></div>
      <div style="flex:1">
        <h2>${escapeHtml(p.name)}</h2>
        <div class="muted">Brand: ${escapeHtml(p.brand)} • SKU: ${p.id}</div>
        <div style="margin:12px 0;font-size:20px;font-weight:800">₹${formatINR(p.price)}</div>
        <div style="margin-bottom:12px"><strong>Available Brands:</strong> ${[p.brand, 'WashPro', 'HeatWave'].join(', ')}</div>
        <div style="display:flex;gap:8px;margin-bottom:14px">
          <button class="btn btn-primary" onclick="addToCart('${p.id}'); window.location.href='checkout.html'">Buy Now</button>
          <button class="btn btn-outline" onclick="addToCart('${p.id}')">Add to Cart</button>
        </div>
        <h4>Product Details</h4>
        <p class="muted">High-quality showroom appliance. Warranty & installation options available. (Demo data)</p>
      </div>
    </div>
  `;
}

// Cart render
function renderCart(){
  const container = document.getElementById('cartItems');
  const summary = document.getElementById('cartSummary');
  if(!container || !summary) { updateCartBadge(); return; }
  container.innerHTML = '';
  const cart = loadCart();
  const ids = Object.keys(cart);
  if(ids.length === 0){ container.innerHTML = '<div class="muted" style="padding:12px;text-align:center">Your cart is empty</div>'; summary.textContent='₹0'; updateCartBadge(); return; }
  let subtotal = 0;
  ids.forEach(id=>{
    const item = cart[id];
    const p = PRODUCTS.find(x=>x.id === id);
    if(!p) return;
    subtotal += p.price * item.qty;
    const div = document.createElement('div'); div.className = 'cart-item';
    div.innerHTML = `
      <img src="${p.img}" alt="${escapeHtml(p.name)}">
      <div style="flex:1">
        <div style="font-weight:700">${escapeHtml(p.name)}</div>
        <div class="muted">₹${formatINR(p.price)} • ${escapeHtml(p.brand)}</div>
        <div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px">
          <div class="qty"><button onclick="changeQty('${id}',-1)">−</button><div style="min-width:28px;text-align:center">${item.qty}</div><button onclick="changeQty('${id}',1)">+</button></div>
          <div style="text-align:right"><div style="font-weight:700">₹${formatINR(p.price * item.qty)}</div><button class="btn btn-outline" onclick="removeFromCart('${id}')">Remove</button></div>
        </div>
      </div>
    `;
    container.appendChild(div);
  });
  summary.textContent = '₹' + formatINR(subtotal);
  updateCartBadge();
}

// Badge
function updateCartBadge(){
  const el = document.getElementById('cartCount');
  if(!el) return;
  const total = Object.values(loadCart()).reduce((s,i)=>s+(i.qty||0),0);
  if(total>0){ el.style.display='inline-block'; el.textContent = total; } else el.style.display='none';
}

// Checkout
function doCheckout(ev){
  ev.preventDefault();
  const form = ev.target;
  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const phone = form.phone.value.trim();
  const address = form.address.value.trim();
  const payment = form.payment.value;
  if(!name || !email || !phone || !address){ alert('Please complete the form'); return; }
  const cart = loadCart();
  if(Object.keys(cart).length === 0){ alert('Cart is empty'); return; }
  let subtotal = 0; const items = [];
  for(const id of Object.keys(cart)){
    const c = cart[id]; const p = PRODUCTS.find(x=>x.id===id);
    if(!p) continue;
    items.push({id:p.id, name:p.name, price:p.price, qty:c.qty, total:p.price*c.qty});
    subtotal += p.price * c.qty;
  }
  const order = {
    id: 'ORD' + Date.now().toString().slice(-6),
    created: new Date().toISOString(),
    customer: {name, email, phone, address},
    payment, items, subtotal, total: subtotal
  };
  const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]'); orders.push(order); localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  localStorage.setItem('last_order', JSON.stringify(order));
  localStorage.removeItem(CART_KEY);
  updateCartBadge();
  window.location.href = 'order-confirm.html?order=' + order.id;
}

// Order confirm render
function renderOrderConfirm(){
  const el = document.getElementById('orderConfirm');
  if(!el) return;
  const q = new URLSearchParams(window.location.search);
  const id = q.get('order');
  const order = JSON.parse(localStorage.getItem('last_order') || 'null');
  if(!order || order.id !== id){ el.textContent = 'Order not found'; return; }
  const rows = order.items.map(it=>`<tr><td>${escapeHtml(it.name)}</td><td>${it.qty}</td><td>₹${formatINR(it.price)}</td><td>₹${formatINR(it.total)}</td></tr>`).join('');
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div><h2>Order Confirmed</h2><div class="muted">Order ID: <strong>${order.id}</strong></div></div>
      <div><button class="btn btn-primary" onclick="window.print()">Print Invoice</button></div>
    </div>
    <div class="invoice" style="margin-top:12px">
      <div><strong>${escapeHtml(order.customer.name)}</strong> • ${escapeHtml(order.customer.phone)} • ${escapeHtml(order.customer.email)}</div>
      <div style="margin-top:8px">${escapeHtml(order.customer.address)}</div>
      <table class="table" style="width:100%;margin-top:12px"><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
      <div style="display:flex;justify-content:space-between;margin-top:12px"><div>Subtotal</div><div>₹${formatINR(order.subtotal)}</div></div>
      <div style="display:flex;justify-content:space-between;margin-top:6px"><div style="font-weight:800">Total</div><div style="font-weight:800">₹${formatINR(order.total)}</div></div>
    </div>
    <div style="margin-top:12px">A confirmation email (demo) can be sent — click below to open your mail client.</div>
    <div style="margin-top:8px"><a class="btn btn-outline" href="mailto:${encodeURIComponent('customer@example.com')}?subject=Order%20Confirmation%20${'ORDER'}&body=${encodeURIComponent('Thank you for your order. Order ID: ')}">Open Mail Client</a></div>
  `;
}

// Search & Filter helpers
function filterProductsByBrand(brand){
  if(!brand) return PRODUCTS;
  return PRODUCTS.filter(p=>p.brand === brand);
}
function searchProducts(q){
  const s = q.trim().toLowerCase();
  if(!s) return PRODUCTS;
  return PRODUCTS.filter(p => (p.name + ' ' + p.brand + ' ' + p.category).toLowerCase().includes(s));
}

// DOM wiring
document.addEventListener('DOMContentLoaded', ()=>{
  updateCartBadge();
  // product grid
  if(document.getElementById('productGrid')){
    const params = new URLSearchParams(window.location.search);
    const brandParam = params.get('brand');
    if(window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/')) renderProductGrid(10);
    else {
      // if brand filter param present
      if(brandParam){ renderProductGridClient(PRODUCTS.filter(p=>p.brand === brandParam)); }
      else renderProductGridClient(PRODUCTS);
    }
  }
  if(document.getElementById('productDetail')) renderProductDetail();
  if(document.getElementById('cartItems')) renderCart();
  const cf = document.getElementById('checkoutForm');
  if(cf){ renderCart(); cf.addEventListener('submit', doCheckout); }
  if(document.getElementById('orderConfirm')) renderOrderConfirm();
  const searchInput = document.getElementById('searchInput');
  if(searchInput){
    searchInput.addEventListener('input', (e)=>{
      const list = searchProducts(e.target.value);
      renderProductGridClient(list);
    });
  }
  const bf = document.getElementById('brandFilter');
  if(bf){
    bf.addEventListener('change', (e)=>{
      const list = filterProductsByBrand(e.target.value);
      renderProductGridClient(list);
    });
    const brands = Array.from(new Set(PRODUCTS.map(x=>x.brand))).sort();
    brands.forEach(b=>{ const o = document.createElement('option'); o.value = b; o.textContent = b; bf.appendChild(o); });
  }
});

// Expose to window for inline onclicks
window.addToCart = addToCart;
window.changeQty = changeQty;
window.removeFromCart = removeFromCart;
window.clearCart = clearCart;
window.doCheckout = doCheckout;
