// Full upgraded Farmer Market Place SPA
// Features: Home, Shop, Sell (farmer), Orders, Admin, Auth, Cart, Checkout, CRUD, Search, Responsive
(function(){
  const KEYS = {USERS:'fmp_users', PRODS:'fmp_products', ORDERS:'fmp_orders', SESS:'fmp_session', CART:'fmp_cart'};
  // DOM
  const app = document.getElementById('app');
  const authArea = document.getElementById('auth-area');
  const cartBtn = document.getElementById('cartBtn');
  const cartCount = document.getElementById('cartCount');
  const modal = document.getElementById('modal');
  const modalBody = document.getElementById('modalBody');
  const modalClose = document.getElementById('modalClose');

  // seed data if missing
  if(!localStorage.getItem(KEYS.USERS)){
    const admin = {id:'u_admin', name:'Administrator', email:'admin@farm.com', pass:'admin', role:'admin'};
    localStorage.setItem(KEYS.USERS, JSON.stringify([admin]));
  }
  if(!localStorage.getItem(KEYS.PRODS)){
    const seed = [
      {id:'p1',name:'Spiced Mango Pickle',price:199,img:'https://images.unsplash.com/photo-1601004890684-d8cbf643f5f2?auto=format&fit=crop&w=800&q=60',ownerId:null},
      {id:'p2',name:'Organic Cold-Pressed Oil',price:499,img:'https://images.unsplash.com/photo-1524594154905-ecf0f9b1b2a7?auto=format&fit=crop&w=800&q=60',ownerId:null},
      {id:'p3',name:'Handmade Jaggery',price:129,img:'https://images.unsplash.com/photo-1628157588553-3b0e39f7b6f0?auto=format&fit=crop&w=800&q=60',ownerId:null}
    ];
    localStorage.setItem(KEYS.PRODS, JSON.stringify(seed));
  }
  if(!localStorage.getItem(KEYS.ORDERS)) localStorage.setItem(KEYS.ORDERS, JSON.stringify([]));
  if(!sessionStorage.getItem(KEYS.CART)) sessionStorage.setItem(KEYS.CART, JSON.stringify([]));

  // helpers
  function load(key){ try{ return JSON.parse(localStorage.getItem(key)); }catch(e){ return null; } }
  function save(key,val){ localStorage.setItem(key, JSON.stringify(val)); }
  function loadSess(){ try{ return JSON.parse(sessionStorage.getItem(KEYS.SESS)); }catch(e){return null} }
  function saveSess(u){ sessionStorage.setItem(KEYS.SESS, JSON.stringify(u)); renderAuth(); }
  function clearSess(){ sessionStorage.removeItem(KEYS.SESS); renderAuth(); }
  function uid(){ return 'id_'+Math.random().toString(36).slice(2,9); }
  function getCart(){ return JSON.parse(sessionStorage.getItem(KEYS.CART) || '[]'); }
  function saveCart(c){ sessionStorage.setItem(KEYS.CART, JSON.stringify(c)); renderCartCount(); }
  function addToCart(id){ const c=getCart(); const it=c.find(x=>x.id===id); if(it) it.qty++; else c.push({id,qty:1}); saveCart(c); alert('Added to cart'); }
  function removeFromCart(id){ let c=getCart(); c=c.filter(x=>x.id!==id); saveCart(c); renderCartModal(); }
  function clearCart(){ saveCart([]); }

  // render auth area & cart count
  function renderAuth(){
    const s = loadSess();
    if(s){
      authArea.innerHTML = '<span class="small">Hi, '+escapeHtml(s.name)+'</span> <button id="logoutBtn" class="btn">Logout</button>';
      document.getElementById('logoutBtn').addEventListener('click', ()=>{ clearSess(); route('/home'); });
    } else {
      authArea.innerHTML = '<a href="#/login" class="nav-link">Sign In</a>';
    }
    renderCartCount();
  }
  function renderCartCount(){ const c=getCart(); const total = c.reduce((s,i)=>s+i.qty,0); cartCount.textContent = total; }

  // modal helpers
  modalClose.addEventListener('click', ()=> modal.classList.add('hidden'));
  modal.addEventListener('click', (e)=> { if(e.target===modal) modal.classList.add('hidden'); });

  // routes map (single declaration)
  const routes = {
    '/home': homeView,
    '/shop': shopView,
    '/sell': sellView,
    '/login': loginView,
    '/orders': ordersView,
    '/admin': adminView
  };

  // navigation
  window.addEventListener('hashchange', navigate);
  function route(path){ location.hash = path; }
  function navigate(){ const p = location.hash.replace('#','') || '/home'; (routes[p]||homeView)(); renderAuth(); renderCartCount(); }
  // escape html helper
  function escapeHtml(s){ return String(s||'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

  // VIEWS
  function homeView(){
    const prods = load(KEYS.PRODS) || [];
    app.innerHTML = `
      <section class="card">
        <div style="display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap">
          <div style="flex:1;min-width:260px">
            <h1>Quality value-added agricultural products</h1>
            <p class="small">Buy handcrafted goods directly from local producers.</p>
            <div style="margin-top:12px">
              <button class="btn" onclick="route('/shop')">Shop Now</button>
              <button class="btn secondary" onclick="route('/sell')">Sell Your Products</button>
            </div>
          </div>
          <div style="width:420px"><img src="https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=700&q=60" style="width:100%;border-radius:12px"></div>
        </div>
      </section>
      <section class="card"><h3>Featured Products</h3><div class="grid">${prods.slice(0,6).map(p=>productCardHtml(p)).join('')}</div></section>
    `;
    attachProductButtons();
  }

  function shopView(){
    const prods = load(KEYS.PRODS) || [];
    app.innerHTML = `
      <section class="card"><div style="display:flex;justify-content:space-between;align-items:center">
        <h2>Shop</h2>
        <div style="display:flex;gap:8px;align-items:center">
          <input id="search" class="input" placeholder="Search products..." style="max-width:320px">
          <select id="sort" class="input" style="width:140px"><option value="">Sort</option><option value="price-asc">Price ↑</option><option value="price-desc">Price ↓</option></select>
        </div>
      </div>
      <div id="shopGrid" class="grid" style="margin-top:12px">${prods.map(p=>productCardHtml(p)).join('')}</div></section>
    `;
    document.getElementById('search').addEventListener('input', (e)=> filterShop(e.target.value));
    document.getElementById('sort').addEventListener('change', (e)=> sortShop(e.target.value));
    attachProductButtons();
  }

  function filterShop(q){
    const prods = load(KEYS.PRODS) || [];
    const grid = document.getElementById('shopGrid');
    grid.innerHTML = prods.filter(p=>p.name.toLowerCase().includes((q||'').toLowerCase())).map(p=>productCardHtml(p)).join('');
    attachProductButtons();
  }
  function sortShop(mode){
    let prods = load(KEYS.PRODS) || [];
    if(mode==='price-asc') prods = prods.sort((a,b)=>a.price-b.price);
    else if(mode==='price-desc') prods = prods.sort((a,b)=>b.price-a.price);
    document.getElementById('shopGrid').innerHTML = prods.map(p=>productCardHtml(p)).join('');
    attachProductButtons();
  }

  function sellView(){
    const s = loadSess();
    if(!s || s.role!=='farmer'){ app.innerHTML = '<section class="card"><h3>Sell</h3><div class="small">Please login as Farmer to add products.</div></section>'; return; }
    const my = (load(KEYS.PRODS)||[]).filter(p=>p.ownerId===s.id);
    app.innerHTML = `
      <section class="card"><h2>Sell — Your Products</h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <input id="p-name" class="input half" placeholder="Product name">
          <input id="p-price" class="input half" placeholder="Price">
          <input id="p-img" class="input" placeholder="Image URL (optional)">
          <div style="width:100%;margin-top:10px"><button class="btn" id="addProductBtn">Add Product</button></div>
        </div>
      </section>
      <section class="card"><h3>Your Listings</h3><div id="myList" class="grid">${my.map(p=>productCardHtml(p)).join('')}</div></section>
    `;
    document.getElementById('addProductBtn').addEventListener('click', ()=>{
      const name = document.getElementById('p-name').value.trim();
      const price = Number(document.getElementById('p-price').value);
      const img = document.getElementById('p-img').value.trim() || 'https://images.unsplash.com/photo-1524594154905-ecf0f9b1b2a7?auto=format&fit=crop&w=800&q=60';
      if(!name||!price) return alert('Enter name and price');
      const prods = load(KEYS.PRODS) || [];
      const p = {id: uid(), name, price, img, ownerId: loadSess().id};
      prods.push(p); save(KEYS.PRODS, prods); route('/sell');
    });
    attachProductButtons();
  }

  function loginView(){
    app.innerHTML = `
      <section class="card">
        <h2>Sign in / Register</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input id="li-email" class="input half" placeholder="Email">
          <input id="li-pass" class="input half" type="password" placeholder="Password">
          <div style="width:100%"><button class="btn" id="doLogin">Login</button></div>
        </div>
        <hr>
        <h3>Create account</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input id="r-name" class="input half" placeholder="Name">
          <input id="r-email" class="input half" placeholder="Email">
          <input id="r-pass" class="input half" type="password" placeholder="Password">
          <select id="r-role" class="input half"><option value="buyer">Buyer</option><option value="farmer">Farmer</option></select>
          <div style="width:100%"><button class="btn" id="doReg">Register</button></div>
        </div>
      </section>
    `;
    document.getElementById('doLogin').addEventListener('click', ()=>{
      const email = document.getElementById('li-email').value.trim();
      const pass = document.getElementById('li-pass').value;
      const users = load(KEYS.USERS) || [];
      const u = users.find(x=>x.email===email && x.pass===pass);
      if(!u) return alert('Invalid credentials');
      saveSess(u); route(u.role==='farmer'?'/sell':'/shop');
    });
    document.getElementById('doReg').addEventListener('click', ()=>{
      const name = document.getElementById('r-name').value.trim();
      const email = document.getElementById('r-email').value.trim();
      const pass = document.getElementById('r-pass').value;
      const role = document.getElementById('r-role').value;
      if(!name||!email||!pass) return alert('Fill all fields');
      const users = load(KEYS.USERS) || [];
      if(users.find(x=>x.email===email)) return alert('Email exists');
      const u = {id: uid(), name, email, pass, role};
      users.push(u); save(KEYS.USERS, users); alert('Registered — please login'); route('/login');
    });
  }

  function ordersView(){
    const s = loadSess();
    if(!s) return app.innerHTML='<section class="card"><h3>Orders</h3><div class="small">Please sign in to view orders.</div></section>';
    let orders = load(KEYS.ORDERS) || [];
    if(s.role==='buyer') orders = orders.filter(o=>o.buyerId===s.id);
    app.innerHTML = `<section class="card"><h2>Orders</h2>${orders.length? orders.map(o=>renderOrderHtml(o)).join('') : '<div class="small">No orders found</div>'}</section>`;
  }

  function adminView(){
    const s = loadSess();
    if(!s || s.role!=='admin') return app.innerHTML='<section class="card"><h3>Admin</h3><div class="small">Sign in as admin to manage the platform. Default admin: admin@farm.com / admin</div></section>';
    const users = load(KEYS.USERS) || [];
    const prods = load(KEYS.PRODS) || [];
    const orders = load(KEYS.ORDERS) || [];
    app.innerHTML = `
      <section class="card"><h2>Admin Dashboard — ${escapeHtml(s.name)}</h2></section>
      <section class="card"><h3>Users (${users.length})</h3>
        <table class="table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Action</th></tr></thead><tbody>
        ${users.map(u=>`<tr><td>${escapeHtml(u.name)}</td><td>${escapeHtml(u.email)}</td><td>${escapeHtml(u.role)}</td><td>${u.id==='u_admin'? '—' : '<button class="btn admin-del-user" data-id="'+u.id+'">Delete</button>'}</td></tr>`).join('')}
        </tbody></table>
      </section>
      <section class="card"><h3>Products (${prods.length})</h3>
        <table class="table"><thead><tr><th>Product</th><th>Price</th><th>Owner</th><th>Action</th></tr></thead><tbody>
        ${prods.map(p=>`<tr><td>${escapeHtml(p.name)}</td><td>₹${p.price}</td><td>${p.ownerId || 'Platform'}</td><td><button class="btn admin-del-prod" data-id="${p.id}">Delete</button></td></tr>`).join('')}
        </tbody></table>
      </section>
      <section class="card"><h3>Orders (${orders.length})</h3>
        ${orders.length? orders.map(o=>`<div class="card"><strong>Order ${o.id}</strong><div class="small">By: ${o.buyerId} — ${new Date(o.created).toLocaleString()}</div>${ o.items.map(it=>`<div class="small">${escapeHtml(it.product.name)} x ${it.qty}</div>`).join('')}</div>`).join('') : '<div class="small">No orders</div>'}
      </section>
    `;
    // attach admin actions after rendering
    setTimeout(()=>{
      document.querySelectorAll('.admin-del-user').forEach(btn=> btn.addEventListener('click', (e)=>{
        const id = e.target.dataset.id;
        if(!confirm('Delete user?')) return;
        let users = load(KEYS.USERS) || []; users = users.filter(u=>u.id!==id); save(KEYS.USERS, users); route('/admin');
      }));
      document.querySelectorAll('.admin-del-prod').forEach(btn=> btn.addEventListener('click', (e)=>{
        const id = e.target.dataset.id;
        if(!confirm('Delete product?')) return;
        let prods = load(KEYS.PRODS) || []; prods = prods.filter(p=>p.id!==id); save(KEYS.PRODS, prods); route('/admin');
      }));
    }, 30);
  }

  // product card html (safe)
  function productCardHtml(p){
    return `<div class="product card" data-id="${p.id}"><img src="${p.img}" alt="${escapeHtml(p.name)}"><div class="product-body"><h4 class="product-title">${escapeHtml(p.name)}</h4><div class="product-price">₹${p.price}</div><div class="product-actions"><button class="btn view-btn" data-id="${p.id}">View</button><button class="btn" data-id="${p.id}" onclick="(function(id){window.__fmp_addToCart && window.__fmp_addToCart(id)})(this.getAttribute('data-id'))">Add to cart</button></div></div></div>`;
  }

  // attach product buttons using delegation where possible
  function attachProductButtons(){
    // view buttons
    document.querySelectorAll('.view-btn').forEach(b=> b.addEventListener('click', (e)=> openProduct(e.target.dataset.id)));
    // add to cart buttons (use global safe function)
    window.__fmp_addToCart = function(id){ addToCart(id); }
  }

  function openProduct(id){
    const p = (load(KEYS.PRODS)||[]).find(x=>x.id===id);
    if(!p) return alert('Not found');
    modalBody.innerHTML = `<div style="display:flex;gap:16px"><img src="${p.img}" style="width:260px;height:180px;object-fit:cover;border-radius:8px"><div><h3>${escapeHtml(p.name)}</h3><div class="small">₹${p.price}</div><p class="small">Value-added product from local producer.</p><div style="margin-top:12px"><button class="btn" id="modalAdd">Add to cart</button> <button class="btn secondary" id="modalCloseBtn">Close</button></div></div></div>`;
    modal.classList.remove('hidden');
    document.getElementById('modalAdd').addEventListener('click', ()=>{ addToCart(p.id); modal.classList.add('hidden'); });
    document.getElementById('modalCloseBtn').addEventListener('click', ()=> modal.classList.add('hidden'));
  }

  function renderOrderHtml(o){
    return `<div class="card"><strong>Order ${o.id}</strong><div class="small">By: ${o.buyerId} — ${new Date(o.created).toLocaleString()}</div>${ o.items.map(it=>`<div class="small">${escapeHtml(it.product.name)} x ${it.qty} — ₹${it.product.price}</div>`).join('')}</div>`;
  }

  // CART modal
  cartBtn.addEventListener('click', renderCartModal);
  function renderCartModal(){
    const c = getCart(); const prods = load(KEYS.PRODS) || [];
    if(!c.length){ modalBody.innerHTML = '<div class="card"><h3>Cart</h3><div class="small">Your cart is empty</div></div>'; modal.classList.remove('hidden'); return; }
    modalBody.innerHTML = '<div class="card"><h3>Your Cart</h3>' + c.map(ci=>{ const p = prods.find(x=>x.id===ci.id); return `<div class="product-row" style="display:flex;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid #f2f2f2"><img src="${p.img}" style="width:64px;height:48px;object-fit:cover;border-radius:6px;margin-right:8px"><div style="flex:1"><strong>${escapeHtml(p.name)}</strong><div class="small">₹${p.price} x ${ci.qty}</div></div><div><button class="btn" data-id="${p.id}" onclick="(function(id){window.__fmp_remove && window.__fmp_remove(id)})(this.getAttribute('data-id'))">Remove</button></div></div>`; }).join('') + `<div style="margin-top:12px"><button class="btn" id="checkoutBtn">Checkout</button> <button class="btn secondary" id="continueBtn">Continue</button></div></div>`;
    modal.classList.remove('hidden');
    window.__fmp_remove = function(id){ removeFromCart(id); };
    document.getElementById('checkoutBtn').addEventListener('click', ()=>{
      const s = loadSess(); if(!s){ alert('Login to checkout'); route('/login'); modal.classList.add('hidden'); return; }
      // build order
      const prods = load(KEYS.PRODS)||[]; const items = getCart().map(ci=>({product: prods.find(p=>p.id===ci.id), qty:ci.qty}));
      const orders = load(KEYS.ORDERS) || []; const ord = {id: uid(), buyerId: s.id, items, created: new Date().toISOString()}; orders.push(ord); save(KEYS.ORDERS, orders); clearCart(); modal.classList.add('hidden'); alert('Order placed: '+ord.id); route('/orders');
    });
    document.getElementById('continueBtn').addEventListener('click', ()=> modal.classList.add('hidden'));
  }

  // storage helpers used in other scopes
  function getCart(){ return JSON.parse(sessionStorage.getItem(KEYS.CART) || '[]'); }
  function clearCart(){ saveCart([]); }
  function removeFromCart(id){ let c = getCart(); c = c.filter(x=>x.id!==id); saveCart(c); renderCartModal(); }
  function addToCart(id){ const c=getCart(); const it=c.find(x=>x.id===id); if(it) it.qty++; else c.push({id,qty:1}); saveCart(c); renderCartCount(); alert('Added to cart'); }
  function renderCartCount(){ const total = getCart().reduce((s,i)=>s+i.qty,0); cartCount.textContent = total; }

  // init
  function route(p){ location.hash = p; }
  function navigate(){ const p = location.hash.replace('#','') || '/home'; (routes[p]||homeView)(); renderAuth(); renderCartCount(); }
  window.addEventListener('hashchange', navigate);

  // start
  renderAuth();
  navigate();

})(); // end IIFE
