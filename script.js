/* ══════════════════════════════════════════════════════
   DATA — Catalogue produits (Récupéré depuis PostgreSQL)
══════════════════════════════════════════════════════ */
let CATALOG = [];

const TAGS = ['Sérum', 'Nettoyant', 'Crème hydratante', 'Masque', 'Eau micellaire', 'Protection solaire', 'Anti-acné', 'Gommage'];

/**
 * Charge les produits depuis la base de données via PHP
 */
async function loadProducts() {
  try {
    const response = await fetch('get_products.php');
    const data = await response.json();

    if (data.error) {
      console.error("Erreur DB:", data.error);
      return;
    }

    // Mapping des noms de colonnes DB vers le format attendu par le JS
    CATALOG = data.map(p => ({
      id: parseInt(p.id),
      brand: p.brand_name,
      name: p.name,
      category: p.category_name,
      desc: p.description,
      price: parseFloat(p.price),
      image: p.image_url || 'images/placeholder.jpeg',
      stars: parseInt(p.stars) || 5,
      variants: Array.isArray(p.variants) ? p.variants : (p.variants ? p.variants.replace(/{|}/g, '').split(',') : ['Standard']),
      skinType: p.skin_type,
      badge: p.badge,
      icon: '✨' // Icône par défaut
    }));

    renderProducts();
  } catch (err) {
    console.error("Erreur de chargement des produits:", err);
  }
}

/* ══════════════════════════════════════════════════════
   STATE
══════════════════════════════════════════════════════ */
let cart = JSON.parse(localStorage.getItem('lumiere_cart')) || [];
let wishlist = new Set(JSON.parse(localStorage.getItem('lumiere_wishlist')) || []);

function saveCart() {
  localStorage.setItem('lumiere_cart', JSON.stringify(cart));
}
function saveWishlist() {
  localStorage.setItem('lumiere_wishlist', JSON.stringify(Array.from(wishlist)));
}

let qvQty = 1;
let qvProduct = null;

/* ══════════════════════════════════════════════════════
   UTILS (COOKIES & FORMAT)
══════════════════════════════════════════════════════ */
const fmt = n => n.toFixed(3).replace('.', ',') + ' DT';

// 🍪 Fonctions Cookies simples
function setCookie(name, value, days) {
  const date = new Date();
  date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
  const expires = "; expires=" + date.toUTCString();
  document.cookie = name + "=" + (value || "") + expires + "; path=/";
}

function getCookie(name) {
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }
  return null;
}

function toast(msg, type = 'success') {
  const icons = { success: '✓', info: 'ℹ', error: '✕' };
  const container = document.getElementById('toast-container');
  if (!container) return;
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${msg}</span>`;
  container.appendChild(t);
  setTimeout(() => { t.classList.add('toast-out'); setTimeout(() => t.remove(), 300); }, 3200);
}

// 🎨 Système d'icônes SVG Pro
const ICONS = {
  rose: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7.5a4.5 4.5 0 1 1 4.5 4.5M12 7.5A4.5 4.5 0 1 0 7.5 12M12 7.5V21m0-13.5L9 9m3-1.5L15 9"/></svg>',
  droplet: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>',
  sparkles: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></svg>',
  leaf: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
  sun: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
};

/* ══════════════════════════════════════════════════════
   RENDER PRODUCTS & FILTERS
══════════════════════════════════════════════════════ */
function renderProducts() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  // Détection du filtre dans l'URL (ex: collection.html?filter=Soin Visage)
  const params = new URLSearchParams(window.location.search);
  let activeFilter = params.get('filter');

  // Si le filtre est "all" ou vide, on affiche tout
  if (!activeFilter || activeFilter.toLowerCase() === 'all') activeFilter = null;

  // 🔄 Synchronisation visuelle des onglets
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.classList.remove('active');
    const tabFilter = tab.dataset.filter;
    if (!activeFilter && tabFilter === 'all') tab.classList.add('active');
    if (activeFilter && tabFilter === activeFilter) tab.classList.add('active');
  });

  console.log("Filtre actif :", activeFilter);

  // Filtrage du catalogue si un filtre est présent (comparaison robuste)
  const productsToDisplay = activeFilter
    ? CATALOG.filter(p => {
      const cat = p.category ? p.category.toLowerCase().trim() : '';
      const skin = p.skinType ? p.skinType.toLowerCase().trim() : '';
      const f = activeFilter.toLowerCase().trim();

      // Logique Budget
      if (f === 'budget-small') return p.price < 50;
      if (f === 'budget-medium') return p.price >= 50 && p.price <= 100;
      if (f === 'budget-large') return p.price > 100;

      // Logique Spécifique (ex: Masque)
      if (f === 'masque') return cat.includes('masque');

      // Comparaison Classique
      return cat === f || skin === f;
    })
    : CATALOG;

  console.log("Produits à afficher :", productsToDisplay.length);

  if (productsToDisplay.length === 0) {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding:100px 0; color:var(--taupe);">Aucun produit trouvé dans cette catégorie.</div>';
    return;
  }

  grid.innerHTML = productsToDisplay.map((p, i) => {
    let badgeHtml = '';
    if (p.badge === 'best') badgeHtml = '<span class="product-badge badge-best">Best-seller</span>';
    else if (p.badge === 'new') badgeHtml = '<span class="product-badge badge-new">Nouveau</span>';
    else if (p.badge === 'excl') badgeHtml = '<span class="product-badge badge-excl">Exclusif</span>';

    const isWishlisted = wishlist.has(p.id);
    const wIcon = isWishlisted ? '♥' : '♡';
    const wStyle = isWishlisted ? 'style="color:#E86060;"' : '';

    return `
      <div class="product-card fade-up" style="transition-delay: ${i * 0.07}s" data-id="${p.id}">
        <div class="product-img-wrap" onclick="openQuickView(CATALOG.find(x => x.id === ${p.id}))" style="cursor:zoom-in;">
          <img src="${p.image}" alt="${p.name}" class="product-img-main" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
          <div class="prod-placeholder prod-img-${(i % 8) + 1}" style="display:none;"><div style="font-size:72px; opacity:0.6;">${p.icon}</div></div>
          ${badgeHtml}
          <button class="wishlist-btn" ${wStyle} onclick="event.stopPropagation(); toggleWishlist(${p.id})">${wIcon}</button>
          <div class="product-actions">
            <button class="btn-add" onclick="event.stopPropagation(); addToCart(CATALOG.find(x => x.id === ${p.id}), CATALOG.find(x => x.id === ${p.id}).variants[0])">Ajouter au panier</button>
          </div>
        </div>
        <p class="product-brand">${p.brand}</p>
        <div class="stars">${'★'.repeat(p.stars)}${'☆'.repeat(5 - p.stars)}</div>
        <h3 class="product-name">${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
        <p class="product-price">${fmt(p.price)}</p>
      </div>`;
  }).join('');

  setTimeout(() => {
    if (window.revealObs) {
      document.querySelectorAll('#products-grid .fade-up').forEach(el => revealObs.observe(el));
    }
  }, 100);
}

window.toggleWishlist = (id) => {
  if (wishlist.has(id)) {
    wishlist.delete(id);
    toast('Retiré de la liste de souhaits', 'info');
  } else {
    wishlist.add(id);
    toast('Ajouté à la liste de souhaits 💛', 'success');
  }
  saveWishlist();

  // Update UI if on collection page
  const cards = document.querySelectorAll('#products-grid .product-card');
  cards.forEach(card => {
    if (parseInt(card.dataset.id) === id) {
      const wBtn = card.querySelector('.wishlist-btn');
      wBtn.textContent = wishlist.has(id) ? '♥' : '♡';
      wBtn.style.color = wishlist.has(id) ? '#E86060' : '';
    }
  });

  // Update Quick View if open
  if (qvProduct && qvProduct.id === id) {
    const qvWishBtn = document.getElementById('qv-wish');
    if (qvWishBtn) {
      qvWishBtn.textContent = wishlist.has(id) ? '♥' : '♡';
      qvWishBtn.style.color = wishlist.has(id) ? '#E86060' : '';
    }
  }
};

/* ══════════════════════════════════════════════════════
   CART ENGINE
══════════════════════════════════════════════════════ */
function cartTotal() {
  return cart.reduce((s, i) => s + i.price * i.qty, 0);
}

function renderCart() {
  const el = document.getElementById('cart-items');
  const fullPageEl = document.getElementById('panier-items'); // For panier.html

  const count = cart.reduce((s, i) => s + i.qty, 0);

  // update badge
  document.querySelectorAll('.cart-badge').forEach(b => b.textContent = count);

  const countLabels = document.querySelectorAll('#cart-count-label, #panier-count-label');
  countLabels.forEach(lbl => {
    lbl.textContent = `${count} article${count > 1 ? 's' : ''}`;
  });

  const cartHtml = cart.length === 0
    ? `<div class="cart-empty">Votre panier est vide.<br><br><em>Explorez nos produits d'exception.</em></div>`
    : cart.map((item, idx) => `
      <div class="cart-item">
        <div class="ci-img" style="background:${itemBg(item.id)}">
          <img src="${item.image}" alt="${item.name}" style="width:100%; height:100%; object-fit:cover; border-radius:2px;" onerror="this.style.display='none'; this.parentElement.innerHTML='${item.icon}';">
        </div>
        <div class="ci-body">
          <p class="ci-brand">${item.brand}</p>
          <p class="ci-name">${item.name}</p>
          <p class="ci-variant">${item.selectedVariant}</p>
          <div class="ci-qty-row">
            <div class="ci-qty">
              <button onclick="changeQty(${idx},-1)">−</button>
              <span>${item.qty}</span>
              <button onclick="changeQty(${idx},1)">+</button>
            </div>
            <button class="ci-remove" onclick="removeItem(${idx})">Retirer</button>
          </div>
        </div>
        <span class="ci-price">${fmt(item.price * item.qty)}</span>
      </div>`).join('');

  if (el) el.innerHTML = cartHtml;
  if (fullPageEl) fullPageEl.innerHTML = cartHtml;

  const sub = cartTotal();
  const ship = sub >= 150 ? 0 : 7.000;

  const subtotals = document.querySelectorAll('#subtotal, #panier-subtotal');
  subtotals.forEach(s => s.textContent = fmt(sub));

  const shippings = document.querySelectorAll('#shipping-cost, #panier-shipping');
  shippings.forEach(s => s.textContent = ship === 0 ? 'Gratuite' : fmt(ship));

  const totals = document.querySelectorAll('#total, #panier-total');
  totals.forEach(t => t.textContent = fmt(sub + ship));
}


function itemBg(id) {
  const bgs = ['#F5E6D8', '#E0ECE8', '#F0E8F0', '#EAE8E0', '#F8E8E0', '#E0E8F0', '#ECF0E0', '#F0EAE8'];
  return bgs[(id - 1) % bgs.length];
}

window.changeQty = (idx, delta) => {
  cart[idx].qty = Math.max(1, cart[idx].qty + delta);
  saveCart();
  renderCart();
  syncCartBackend('update', cart[idx].id, cart[idx].qty);
};

window.removeItem = (idx) => {
  const item = cart[idx];
  cart.splice(idx, 1);
  saveCart();
  renderCart();
  toast(`"${item.name}" retiré du panier`, 'info');
  syncCartBackend('remove', item.id);
};

function addToCart(product, variant, quantity = 1) {
  const existing = cart.find(i => i.id === product.id && i.selectedVariant === variant);
  if (existing) {
    existing.qty += parseInt(quantity);
    toast(`Quantité mise à jour — ${product.name}`, 'info');
  } else {
    cart.push({ ...product, qty: parseInt(quantity), selectedVariant: variant });
    toast(`✓ ${product.name} ajouté au panier`, 'success');
  }
  saveCart();
  renderCart();
  openCart();

  // Sync with backend
  syncCartBackend('add', product.id, quantity);
}

// Function to sync cart actions with PHP session
function syncCartBackend(action, id, qty = 1) {
  const formData = new FormData();
  if (id) formData.append('id', id);
  if (qty) formData.append('qty', qty);

  fetch(`cart.php?action=${action}`, {
    method: 'POST',
    body: formData
  }).catch(err => console.error("Erreur de synchronisation panier:", err));
}

/* ══════════════════════════════════════════════════════
   UI HELPERS
══════════════════════════════════════════════════════ */
function openCart() {
  const drawer = document.getElementById('cart-drawer');
  const overlay = document.getElementById('cart-overlay');
  if (drawer) drawer.classList.add('open');
  if (overlay) overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  const drawer = document.getElementById('cart-drawer');
  const overlay = document.getElementById('cart-overlay');
  if (drawer) drawer.classList.remove('open');
  if (overlay) overlay.classList.remove('active');
  document.body.style.overflow = '';
}

function openQuickView(product) {
  qvProduct = product;
  qvQty = 1;
  const imgs = [product.icon, '🌿', '💎'];

  const imgEl = document.getElementById('qv-img');
  if (imgEl) {
    imgEl.innerHTML = `
      <img src="${product.image}" alt="${product.name}" style="width:100%; height:100%; object-fit:contain;" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
      <div style="font-size:90px;background:${itemBg(product.id)};width:100%;height:100%;display:none;align-items:center;justify-content:center;">${product.icon}</div>
    `;
  }

  const thumbsEl = document.getElementById('qv-thumbs');
  if (thumbsEl) thumbsEl.innerHTML = imgs.map((ic, i) =>
    `<div class="qv-thumb ${i === 0 ? 'active' : ''}" onclick="switchThumb(this,'${ic}',${product.id})">${ic}</div>`
  ).join('');

  document.getElementById('qv-brand').textContent = product.brand;
  document.getElementById('qv-name').textContent = product.name;
  document.getElementById('qv-stars').textContent = '★'.repeat(product.stars) + '☆'.repeat(5 - product.stars);

  const priceEl = document.getElementById('qv-price');
  if (priceEl) {
    priceEl.innerHTML = product.oldPrice
      ? `<span style="text-decoration:line-through;color:var(--beige);font-size:16px;margin-right:10px;">${fmt(product.oldPrice)}</span>${fmt(product.price)}`
      : fmt(product.price);
  }

  document.getElementById('qv-desc').textContent = product.desc;

  const variantsEl = document.getElementById('qv-variants');
  if (variantsEl) {
    variantsEl.innerHTML = product.variants.map((v, i) =>
      `<button class="qv-variant ${i === 0 ? 'active' : ''}" onclick="selectVariant(this)">${v}</button>`
    ).join('');
  }

  document.getElementById('qty-val').textContent = '1';
  const wishBtn = document.getElementById('qv-wish');
  if (wishBtn) {
    wishBtn.textContent = wishlist.has(product.id) ? '♥' : '♡';
    wishBtn.style.color = wishlist.has(product.id) ? '#E86060' : '';
  }

  document.getElementById('quick-view').classList.add('open');
  document.getElementById('qv-overlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

window.switchThumb = (el, icon, productId) => {
  document.querySelectorAll('.qv-thumb').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('qv-img').innerHTML = `<div style="font-size:90px;background:${itemBg(productId)};width:100%;height:100%;display:flex;align-items:center;justify-content:center;">${icon}</div>`;
};

window.selectVariant = (el) => {
  document.querySelectorAll('.qv-variant').forEach(v => v.classList.remove('active'));
  el.classList.add('active');
};

function closeQV() {
  const qv = document.getElementById('quick-view');
  const overlay = document.getElementById('qv-overlay');
  if (qv) qv.classList.remove('open');
  if (overlay) overlay.classList.remove('active');
  document.body.style.overflow = '';
}

/* ══════════════════════════════════════════════════════
   UI HELPERS (SEARCH & AUTH)
══════════════════════════════════════════════════════ */
function openSearch() {
  const overlay = document.getElementById('search-overlay');
  const input = document.getElementById('search-input');
  const results = document.getElementById('search-results');
  if (input) input.value = '';
  
  // Affichage des suggestions par défaut
  if (results) {
    results.innerHTML = `
      <div class="search-suggestions">
        <p class="suggestion-title">Suggestions populaires</p>
        <div class="suggestion-pills">
          <button onclick="runSearch('Sérum')">Sérum</button>
          <button onclick="runSearch('Nuxe')">Nuxe</button>
          <button onclick="runSearch('Soin Visage')">Soin Visage</button>
          <button onclick="runSearch('Nettoyant')">Nettoyant</button>
          <button onclick="runSearch('Bioderma')">Bioderma</button>
          <button onclick="runSearch('Peau Sensible')">Peaux Sensibles</button>
        </div>
      </div>
    `;
  }

  if (overlay) overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
  setTimeout(() => input?.focus(), 300);
}

function closeSearch() {
  const overlay = document.getElementById('search-overlay');
  if (overlay) overlay.classList.remove('active');
  document.body.style.overflow = '';
}

function performSearch(query) {
  const resultsEl = document.getElementById('search-results');
  if (!resultsEl || !query) {
    if (resultsEl) resultsEl.innerHTML = '';
    return;
  }

  const q = query.toLowerCase();
  const res = CATALOG.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.brand.toLowerCase().includes(q) ||
    p.category.toLowerCase().includes(q)
  );

  resultsEl.innerHTML = res.length === 0
    ? `<div style="text-align:center; padding:40px 20px; color:var(--taupe);">
        <p style="font-size:18px; margin-bottom:10px;">Aucun résultat pour "${query}"</p>
        <p style="font-size:13px; opacity:0.7;">Essayez un autre mot-clé ou parcourez nos catégories.</p>
       </div>`
    : res.map(p => {
        const badgeHtml = p.badge ? `<span class="search-badge">${p.badge.toUpperCase()}</span>` : '';
        return `
      <div class="search-item" onclick="closeSearch(); openQuickView(CATALOG.find(x => x.id === ${p.id}))">
        <div class="search-img-box">
          <img src="${p.image}" alt="${p.name}" onerror="this.src='images/placeholder.jpeg'">
          ${badgeHtml}
        </div>
        <div class="search-info">
          <p class="search-cat">${p.category}</p>
          <p class="search-name">${p.name}</p>
          <div class="search-meta">
            <span class="search-price">${fmt(p.price)}</span>
            <span class="search-view">Voir le produit →</span>
          </div>
        </div>
      </div>`;
    }).join('');
}

window.runSearch = (q) => {
  const input = document.getElementById('search-input');
  if (input) {
    input.value = q;
    performSearch(q);
  }
};

function openAuth() {
  const modal = document.getElementById('auth-modal');
  const overlay = document.getElementById('auth-overlay');
  if (modal) modal.classList.add('open');
  if (overlay) overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeAuth() {
  const modal = document.getElementById('auth-modal');
  const overlay = document.getElementById('auth-overlay');
  if (modal) modal.classList.remove('open');
  if (overlay) overlay.classList.remove('active');
  document.body.style.overflow = '';
}

function checkAuth() {
  fetch('auth.php?action=check')
    .then(res => res.json())
    .then(data => {
      const trigger = document.getElementById('login-trigger');
      const profile = document.getElementById('user-profile');
      const loginForm = document.getElementById('login-form');
      const welcome = document.getElementById('profile-welcome');

      if (data.logged_in) {
        if (trigger) trigger.style.color = 'var(--gold)';
        if (welcome) welcome.textContent = `Bienvenue, ${data.user_name || data.user_email}`;
        if (profile) profile.style.display = 'block';
        if (loginForm) loginForm.style.display = 'none';

        // Pré-remplir l'email dans le panier si présent
        const orderEmail = document.getElementById('order-email');
        if (orderEmail && !orderEmail.value) orderEmail.value = data.user_email;
      } else {
        if (trigger) trigger.style.color = '';
        if (profile) profile.style.display = 'none';
        if (loginForm) loginForm.style.display = 'block';
      }
    });
}

/* ══════════════════════════════════════════════════════
   INITIALIZATION & EVENT LISTENERS
══════════════════════════════════════════════════════ */
const savedTheme = getCookie('lumiere_theme') || localStorage.getItem('lumiere_theme');
if (savedTheme === 'dark') {
  document.documentElement.classList.add('dark-mode');
}

document.addEventListener('DOMContentLoaded', () => {
  // 1. Reveal Observer
  window.revealObs = new IntersectionObserver((entries) => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        setTimeout(() => e.target.classList.add('visible'), i * 55);
      }
    });
  }, { threshold: 0.07 });
  document.querySelectorAll('.fade-up').forEach(el => revealObs.observe(el));

  // 2. Navigation & Progress Bar
  const navEl = document.querySelector('nav');
  const progressBar = document.getElementById('progress-bar');
  window.addEventListener('scroll', () => {
    if (progressBar) {
      const pct = (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100;
      progressBar.style.width = pct + '%';
    }
    if (navEl) navEl.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });

  // 2b. Theme Toggle
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark-mode');
    const theme = isDark ? 'dark' : 'light';
    localStorage.setItem('lumiere_theme', theme);
    setCookie('lumiere_theme', theme, 365);
  });

  // 3. Boutons Panier & QuickView
  document.getElementById('close-cart')?.addEventListener('click', closeCart);
  document.getElementById('cart-overlay')?.addEventListener('click', closeCart);
  document.getElementById('cart-trigger')?.addEventListener('click', openCart);
  document.querySelector('.nav-icon[title="Panier"]')?.addEventListener('click', openCart);

  document.getElementById('close-qv')?.addEventListener('click', closeQV);
  document.getElementById('qv-overlay')?.addEventListener('click', closeQV);

  document.getElementById('qty-minus')?.addEventListener('click', () => {
    qvQty = Math.max(1, qvQty - 1);
    document.getElementById('qty-val').textContent = qvQty;
  });
  document.getElementById('qty-plus')?.addEventListener('click', () => {
    qvQty++;
    document.getElementById('qty-val').textContent = qvQty;
  });

  document.getElementById('qv-add-cart')?.addEventListener('click', () => {
    if (!qvProduct) return;
    const v = document.querySelector('.qv-variant.active')?.textContent || qvProduct.variants[0];
    addToCart(qvProduct, v, qvQty);
    closeQV();
  });

  document.getElementById('qv-wish')?.addEventListener('click', () => {
    if (qvProduct) toggleWishlist(qvProduct.id);
  });

  // 4. Recherche Simple
  document.getElementById('search-trigger')?.addEventListener('click', openSearch);
  document.querySelector('.nav-icon[title="Rechercher"]')?.addEventListener('click', openSearch);
  document.getElementById('close-search')?.addEventListener('click', closeSearch);
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      performSearch(e.target.value);
    });
  }

  // 4b. Onglets de filtrage (Page Collection)
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const filter = tab.dataset.filter;

      const url = new URL(window.location);
      if (filter === 'all') url.searchParams.delete('filter');
      else url.searchParams.set('filter', filter);
      window.history.pushState({}, '', url);

      renderProducts();
    });
  });

  // 5. Auth (Login/Register)
  document.getElementById('login-trigger')?.addEventListener('click', openAuth);
  document.getElementById('close-auth')?.addEventListener('click', closeAuth);
  document.getElementById('auth-overlay')?.addEventListener('click', closeAuth);
  document.getElementById('show-register')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
  });
  document.getElementById('show-login')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
  });

  // 5b. Menu Mobile Injection
  const hamburger = document.createElement('button');
  hamburger.className = 'hamburger';
  hamburger.id = 'hamburger';
  hamburger.innerHTML = '<span></span><span></span><span></span>';
  hamburger.setAttribute('aria-label', 'Menu');
  const nav = document.querySelector('nav');
  if (nav && !document.querySelector('.hamburger')) nav.prepend(hamburger);

  document.getElementById('do-login')?.addEventListener('click', () => {
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-pass').value;
    const fd = new FormData();
    fd.append('email', email);
    fd.append('password', pass);
    fetch('auth.php?action=login', { method: 'POST', body: fd })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          toast(`Bienvenue ${data.user_name} !`, 'success');
          checkAuth();
          closeAuth();
        } else {
          toast(data.message, 'error');
        }
      });
  });

  document.getElementById('do-register')?.addEventListener('click', () => {
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const pass = document.getElementById('reg-pass').value;
    if (!email || !pass) { toast('Veuillez remplir tous les champs.', 'error'); return; }
    const fd = new FormData();
    fd.append('full_name', name);
    fd.append('email', email);
    fd.append('password', pass);
    fetch('auth.php?action=register', { method: 'POST', body: fd })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          toast('Compte créé avec succès !', 'success');
          checkAuth();
          closeAuth();
        } else {
          toast(data.message, 'error');
        }
      });
  });

  document.getElementById('do-logout')?.addEventListener('click', () => {
    fetch('auth.php?action=logout').then(res => res.json()).then(data => {
      if (data.success) {
        toast('Déconnexion réussie', 'info');
        checkAuth();
        closeAuth();
      }
    });
  });

  // 6. Checkout
  const showCheckoutBtn = document.getElementById('show-checkout-btn');
  const checkoutForm = document.getElementById('checkout-form');
  if (showCheckoutBtn && checkoutForm) {
    showCheckoutBtn.addEventListener('click', () => {
      if (cart.length === 0) { toast('Votre panier est vide.', 'error'); return; }
      showCheckoutBtn.style.display = 'none';
      checkoutForm.style.display = 'block';
      checkoutForm.scrollIntoView({ behavior: 'smooth' });
    });
  }

  const payMethod = document.getElementById('payment-method');
  const cardDetails = document.getElementById('card-details');
  if (payMethod && cardDetails) {
    payMethod.addEventListener('change', () => {
      cardDetails.style.display = payMethod.value === 'card' ? 'block' : 'none';
    });
  }

  if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const checkoutBtn = document.getElementById('checkout-btn');
      checkoutBtn.disabled = true;
      checkoutBtn.innerText = 'Traitement...';

      const fd = new FormData(checkoutForm);
      fd.append('firstname', document.getElementById('order-firstname').value);
      fd.append('lastname', document.getElementById('order-lastname').value);
      fd.append('tel', document.getElementById('order-tel').value);
      fd.append('address', document.getElementById('order-address').value);
      fd.append('region', document.getElementById('order-region').value);
      fd.append('zip', document.getElementById('order-zip').value);
      fd.append('email', document.getElementById('order-email').value);
      fd.append('payment', document.getElementById('payment-method').value);
      fd.append('card_num', document.getElementById('card-num').value);

      // 🔄 ÉTAPE CRUCIALE : On synchronise tout le panier avant de lancer le checkout
      const syncData = new FormData();
      syncData.append('cart', JSON.stringify(cart));
      
      fetch('cart.php?action=sync_all', { method: 'POST', body: syncData })
        .then(() => {
          // Maintenant que le serveur est à jour, on lance la commande
          return fetch('checkout.php', { method: 'POST', body: fd });
        })
        .then(res => res.json())
        .then(data => {
          checkoutBtn.disabled = false;
          checkoutBtn.innerText = 'Confirmer ma Commande';
          if (data.success) {
            toast('✓ Commande confirmée !', 'success');
            cart = []; saveCart(); renderCart();
            document.querySelector('.panier-main').innerHTML = `
              <div style="text-align:center; padding:100px 20px;">
                <h2 style="font-family:var(--serif); font-size:32px;">Merci pour votre confiance !</h2>
                <p>Votre commande a été enregistrée avec succès.</p>
                <a href="index.html" class="btn-primary" style="display:inline-block; margin-top:30px;">Retour à l'accueil</a>
              </div>`;
            document.querySelector('.panier-summary').style.display = 'none';
          } else {
            toast(data.message || 'Erreur lors de la commande', 'error');
          }
        });
    });
  }

  // 6b. Menu Mobile
  const hamburgerBtn = document.querySelector('.hamburger') || document.getElementById('hamburger');
  hamburgerBtn?.addEventListener('click', () => {
    document.getElementById('mobile-menu')?.classList.add('open');
    document.body.style.overflow = 'hidden';
  });
  document.getElementById('close-mm')?.addEventListener('click', () => {
    document.getElementById('mobile-menu')?.classList.remove('open');
    document.body.style.overflow = '';
  });

  // 6c. Newsletter & Cookies
  document.querySelector('.newsletter-form button')?.addEventListener('click', () => {
    const input = document.querySelector('.newsletter-form input');
    if (input?.value.includes('@')) {
      toast('Bienvenue ! 🌸', 'success');
      input.value = '';
    } else {
      toast('Email invalide', 'error');
    }
  });

  const cookieBanner = document.getElementById('cookie-banner');
  if (cookieBanner && !getCookie('lumiere_cookie_consent')) {
    setTimeout(() => cookieBanner.classList.add('show'), 500);
    document.getElementById('cookie-accept')?.addEventListener('click', () => {
      cookieBanner.classList.remove('show');
      setCookie('lumiere_cookie_consent', 'accepted', 365);
    });
    document.getElementById('cookie-decline')?.addEventListener('click', () => {
      cookieBanner.classList.remove('show');
    });
  }

  // 7. Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSearch(); closeQV(); closeCart(); closeAuth(); }
  });

  // 8. Init Final
  loadProducts();
  renderCart();
  checkAuth();
});

