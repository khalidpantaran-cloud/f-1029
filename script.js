// Frontend script integrated with backend API
const API_BASE = 'https://b-1029.onrender.com/api'; // adjust if your backend runs elsewhere

const productsLocal = [
  { name: 'Adjustable Dumbbell Set', description: 'Space-saving adjustable dumbbells 5–50 lb.', price: 199.99, imageUrl: 'https://images.unsplash.com/photo-1599058917219-6b7ef0a1d2a1?auto=format&fit=crop&w=800&q=60' },
  { name: 'Olympic Barbell 20kg', description: 'Standard 7ft Olympic barbell, durable steel.', price: 129.99, imageUrl: 'https://images.unsplash.com/photo-1517964101365-6e4d7a110eb8?auto=format&fit=crop&w=800&q=60' },
  { name: 'Weight Plates (Set)', description: 'Rubber coated weight plates set for barbells.', price: 159.99, imageUrl: 'https://images.unsplash.com/photo-1583454110555-21b0f0d9f9b4?auto=format&fit=crop&w=800&q=60' },
  { name: 'Power Rack', description: 'Sturdy power rack with pull-up bar and safety pins.', price: 499.00, imageUrl: 'https://images.unsplash.com/photo-1599058917215-39a1b3f9a0d8?auto=format&fit=crop&w=800&q=60' },
  { name: 'Flat/Incline Bench', description: 'Adjustable bench for presses and rows.', price: 119.99, imageUrl: 'https://images.unsplash.com/photo-1605296867304-46d5465a13f1?auto=format&fit=crop&w=800&q=60' },
  { name: 'Kettlebell Set', description: 'Cast iron kettlebells for conditioning and strength.', price: 89.99, imageUrl: 'https://images.unsplash.com/photo-1599058917207-7a48b1a6b4f9?auto=format&fit=crop&w=800&q=60' },
  { name: 'Resistance Bands (5 pc)', description: 'Loop bands for mobility and strength training.', price: 24.99, imageUrl: 'https://images.unsplash.com/photo-1594737625785-4e27b3662d3d?auto=format&fit=crop&w=800&q=60' },
  { name: 'Rowing Machine', description: 'Low-impact full body rowing machine.', price: 799.00, imageUrl: 'https://images.unsplash.com/photo-1605296867304-46d5465a13f1?auto=format&fit=crop&w=800&q=60' },
  { name: 'Treadmill', description: 'Folding treadmill with incline and heart-rate monitor.', price: 899.00, imageUrl: 'https://images.unsplash.com/photo-1553456558-aff63285bdd2?auto=format&fit=crop&w=800&q=60' },
  { name: 'Exercise Bike', description: 'Stationary indoor cycling bike with resistance.', price: 399.00, imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=60' },
  { name: 'Pull-up Assist Bands', description: 'Heavy-duty bands to assist pull-ups and stretching.', price: 34.99, imageUrl: 'https://images.unsplash.com/photo-1583454110539-7f8b8f6d6b6d?auto=format&fit=crop&w=800&q=60' },
  { name: 'Medicine Ball', description: 'Durable medicine ball for core training.', price: 39.99, imageUrl: 'https://images.unsplash.com/photo-1599058917201-4a3b1f9f7b2b?auto=format&fit=crop&w=800&q=60' }
];

// DOM refs
const productListEl = document.getElementById('product-list');
const cartListEl = document.getElementById('cart');
const totalEl = document.getElementById('total');
const cartCountEl = document.getElementById('cart-count');
const checkoutFormEl = document.getElementById('checkout-form');
const cartSectionEl = document.getElementById('cart-section');
const cartBtn = document.getElementById('cart-btn');
const authArea = document.getElementById('auth-area');

let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let auth = JSON.parse(localStorage.getItem('auth') || 'null');
let serverProducts = null;

async function fetchProductsFromServer() {
  try {
    const headers = {};
    if (auth?.token) headers['Authorization'] = 'Bearer ' + auth.token;
    const res = await fetch(`${API_BASE}/products`, { headers });
    if (!res.ok) throw new Error('Failed to fetch');
    const data = await res.json();
    // server returns products with imageUrl and description fields
    serverProducts = data.map(p => ({ id: String(p._id || p.id), name: p.name, price: Number(p.price), description: p.description || p.desc || '', imageUrl: p.imageUrl || p.img || '' }));
    return serverProducts;
  } catch (err) {
    console.warn('Using local products, server not available or auth required.');
    serverProducts = null;
    return productsLocal;
  }
}

function renderProducts(list = productsLocal) {
  productListEl.innerHTML = '';
  const isAdmin = auth?.user && (auth.user.role === 'Admin' || auth.user.role === 'admin');
  (list || []).forEach(p => {
    const image = p.imageUrl || p.img || p.image || '';
    const col = document.createElement('div');
    col.className = 'col-md-4 mb-4';
    col.innerHTML = `
      <div class="card product-card h-100 shadow-sm">
        <img src="${image}" class="card-img-top" alt="${p.name}">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${p.name}</h5>
          <p class="small-desc flex-grow-1">${p.description || p.desc || ''}</p>
          <p class="mb-2"><strong>$${Number(p.price).toFixed(2)}</strong></p>
          <div class="d-flex justify-content-between align-items-center">
            ${isAdmin ? '<button class="btn btn-secondary btn-sm" disabled>Admin</button>' : `<button class="btn btn-primary btn-sm" data-id="${p.id}">Add to cart</button>`}
            <button class="btn btn-outline-secondary btn-sm" data-id="${p.id}" data-action="view">View</button>
          </div>
        </div>
      </div>
    `;
    productListEl.appendChild(col);
  });

  // attach add to cart handlers (use string ids)
  productListEl.querySelectorAll('button[data-id]').forEach(btn => {
    const id = btn.dataset.id;
    if (btn.dataset.action === 'view') {
      btn.addEventListener('click', () => showProductModal(id));
    } else {
      btn.addEventListener('click', () => addToCart(id));
    }
  });
}

let currentProductInModal = null;
let productModal = null;

// Initialize product modal after DOM loads
function initProductModal() {
  const modalEl = document.getElementById('productModal');
  if (modalEl && !productModal) {
    productModal = new bootstrap.Modal(modalEl);
  }
}

function showProductModal(id) {
  if (!productModal) initProductModal();
  if (!productModal) return; // Fallback if modal not available
  const source = serverProducts || productsLocal;
  const p = source.find(x => String(x.id) === String(id));
  if (!p) return;
  
  currentProductInModal = p;
  
  // Populate modal
  document.getElementById('product-modal-name').textContent = p.name;
  document.getElementById('product-modal-price').textContent = `$${Number(p.price).toFixed(2)}`;
  document.getElementById('product-modal-description').textContent = p.description || p.desc || 'No description available.';
  document.getElementById('product-modal-image').src = p.imageUrl || p.img || p.image || '';
  document.getElementById('product-qty-input').value = 1;
  
  // Show sticky add to cart container
  updateStickyCartContainer(p);
  document.getElementById('sticky-add-cart-container').classList.remove('d-none');
  
  // Show modal with animation
  productModal.show();
  
  // Add entrance animation
  setTimeout(() => {
    document.querySelector('.product-modal-content').classList.add('modal-enter');
  }, 10);
}

// Update sticky cart container with product info
function updateStickyCartContainer(product) {
  document.getElementById('sticky-cart-image').src = product.imageUrl || product.img || product.image || '';
  document.getElementById('sticky-cart-name').textContent = product.name;
  document.getElementById('sticky-cart-price').textContent = `$${Number(product.price).toFixed(2)}`;
  document.getElementById('sticky-qty-input').value = 1;
}

// Setup product modal event listeners
function setupProductModalListeners() {
  const qtyDecrease = document.getElementById('product-qty-decrease');
  const qtyIncrease = document.getElementById('product-qty-increase');
  const modalAddCart = document.getElementById('product-modal-add-cart');
  const stickyQtyDecrease = document.getElementById('sticky-qty-decrease');
  const stickyQtyIncrease = document.getElementById('sticky-qty-increase');
  const stickyAddCart = document.getElementById('sticky-add-cart-btn');
  const productModalEl = document.getElementById('productModal');
  
  // Sync quantity inputs
  const syncQtyInputs = () => {
    const modalQty = document.getElementById('product-qty-input').value;
    const stickyQty = document.getElementById('sticky-qty-input');
    if (stickyQty) stickyQty.value = modalQty;
  };
  
  const syncFromSticky = () => {
    const stickyQty = document.getElementById('sticky-qty-input').value;
    const modalQty = document.getElementById('product-qty-input');
    if (modalQty) modalQty.value = stickyQty;
  };
  
  if (qtyDecrease) {
    qtyDecrease.addEventListener('click', () => {
      const input = document.getElementById('product-qty-input');
      const current = parseInt(input.value) || 1;
      if (current > 1) {
        input.value = current - 1;
        syncQtyInputs();
      }
    });
  }
  
  if (qtyIncrease) {
    qtyIncrease.addEventListener('click', () => {
      const input = document.getElementById('product-qty-input');
      const current = parseInt(input.value) || 1;
      if (current < 99) {
        input.value = current + 1;
        syncQtyInputs();
      }
    });
  }
  
  if (stickyQtyDecrease) {
    stickyQtyDecrease.addEventListener('click', () => {
      const input = document.getElementById('sticky-qty-input');
      const current = parseInt(input.value) || 1;
      if (current > 1) {
        input.value = current - 1;
        syncFromSticky();
      }
    });
  }
  
  if (stickyQtyIncrease) {
    stickyQtyIncrease.addEventListener('click', () => {
      const input = document.getElementById('sticky-qty-input');
      const current = parseInt(input.value) || 1;
      if (current < 99) {
        input.value = current + 1;
        syncFromSticky();
      }
    });
  }
  
  if (modalAddCart) {
    modalAddCart.addEventListener('click', () => {
      if (!currentProductInModal) return;
      const qty = parseInt(document.getElementById('product-qty-input').value) || 1;
      addToCartWithQuantity(currentProductInModal.id, qty);
      if (productModal) productModal.hide();
      document.getElementById('sticky-add-cart-container').classList.add('d-none');
    });
  }
  
  if (stickyAddCart) {
    stickyAddCart.addEventListener('click', () => {
      if (!currentProductInModal) return;
      const qty = parseInt(document.getElementById('sticky-qty-input').value) || 1;
      addToCartWithQuantity(currentProductInModal.id, qty);
      if (productModal) productModal.hide();
      document.getElementById('sticky-add-cart-container').classList.add('d-none');
    });
  }
  
  if (productModalEl) {
    productModalEl.addEventListener('hidden.bs.modal', () => {
      document.getElementById('sticky-add-cart-container').classList.add('d-none');
      currentProductInModal = null;
    });
  }
}

function addToCartWithQuantity(id, quantity = 1) {
  const isAdmin = auth?.user && (auth.user.role === 'Admin' || auth.user.role === 'admin');
  if (isAdmin) { 
    alert('Admin accounts cannot add items to the cart. Use a regular user account to place orders.'); 
    return; 
  }

  const prod = (serverProducts || productsLocal).find(p => String(p.id) === String(id));
  if (!prod) return;
  const pid = String(prod.id);
  const item = cart.find(i => String(i.id) === pid);
  if (item) {
    item.qty += quantity;
  } else {
    cart.push({ id: pid, name: prod.name, price: Number(prod.price), qty: quantity });
  }
  saveCart();
  renderCart();
  
  // Show success animation
  showAddToCartSuccess(prod.name, quantity);
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
}

function addToCart(id) {
  addToCartWithQuantity(id, 1);
}

function showAddToCartSuccess(productName, quantity) {
  // Create success notification
  const notification = document.createElement('div');
  notification.className = 'add-to-cart-success';
  notification.innerHTML = `
    <div class="success-content">
      <span class="success-icon">✅</span>
      <span class="success-text">Added ${quantity} x ${productName} to cart!</span>
    </div>
  `;
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => notification.classList.add('show'), 10);
  
  // Remove after animation
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 2000);
}

function removeFromCart(id) {
  cart = cart.filter(i => String(i.id) !== String(id));
  saveCart();
  renderCart();
}

function updateQty(id, delta) {
  const item = cart.find(i => String(i.id) === String(id));
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(id);
  saveCart();
  renderCart();
}

function renderCart() {
  cartListEl.innerHTML = '';
  let total = 0;
  cart.forEach(item => {
    total += item.price * item.qty;
    const li = document.createElement('li');
    li.className = 'list-group-item d-flex justify-content-between align-items-center';
    li.innerHTML = `
      <div>
        <strong>${item.name}</strong><br>
        $${Number(item.price).toFixed(2)} x ${item.qty}
      </div>
      <div class="btn-group" role="group">
        <button class="btn btn-sm btn-warning" data-action="dec" data-id="${item.id}">-</button>
        <button class="btn btn-sm btn-success" data-action="inc" data-id="${item.id}">+</button>
        <button class="btn btn-sm btn-danger" data-action="rem" data-id="${item.id}">Remove</button>
      </div>
    `;
    cartListEl.appendChild(li);
  });
  totalEl.innerText = total.toFixed(2);
  cartCountEl.innerText = cart.reduce((s, i) => s + i.qty, 0);

  // attach cart buttons (use string ids)
  cartListEl.querySelectorAll('button').forEach(b => {
    const id = b.dataset.id;
    if (b.dataset.action === 'dec') b.addEventListener('click', () => updateQty(id, -1));
    if (b.dataset.action === 'inc') b.addEventListener('click', () => updateQty(id, 1));
    if (b.dataset.action === 'rem') b.addEventListener('click', () => removeFromCart(id));
  });

  // toggle checkout form
  const existingNote = document.getElementById('checkout-auth-note');
  if (existingNote) existingNote.remove();
  const isAdmin = auth?.user && (auth.user.role === 'Admin' || auth.user.role === 'admin');
  if (!cart.length) {
    checkoutFormEl.style.display = 'none';
  } else if (!auth?.token) {
    checkoutFormEl.style.display = 'none';
    const note = document.createElement('div');
    note.id = 'checkout-auth-note';
    note.className = 'alert alert-warning mt-3';
    note.innerHTML = 'Please <strong>log in</strong> to place an order. <button class="btn btn-sm btn-primary ms-2" id="checkout-login-btn">Log in</button>';
    cartSectionEl.appendChild(note);
    document.getElementById('checkout-login-btn').addEventListener('click', () => loginModal.show());
  } else if (isAdmin) {
    // Logged in but Admin: block checkout for admin accounts
    checkoutFormEl.style.display = 'none';
    const note = document.createElement('div');
    note.id = 'checkout-auth-note';
    note.className = 'alert alert-secondary mt-3';
    note.innerHTML = 'Admin accounts cannot place orders. Use a regular user account or log out to place an order.';
    cartSectionEl.appendChild(note);
  } else {
    checkoutFormEl.style.display = 'block';
  }
}

// Checkout handler (integrated with backend)
document.getElementById('confirm-checkout').addEventListener('click', async () => {
  const isAdmin = auth?.user && (auth.user.role === 'Admin' || auth.user.role === 'admin');
  if (isAdmin) { alert('Admin accounts cannot place orders.'); return; }

  const name = document.getElementById('customer-name').value.trim();
  const email = document.getElementById('customer-email').value.trim();
  const address = document.getElementById('customer-address').value.trim();
  const phone = '';
  if (!name || !email || !address) { alert('Please fill in all checkout fields.'); return; }
  if (!cart.length) { alert('Cart is empty.'); return; }

  if (!auth?.token) { alert('Please log in to place an order.'); return; }

  const order = { name, email, phone, address, items: cart, total: Number(totalEl.innerText) };
  try {
    const res = await fetch(`${API_BASE}/order/createCheckout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + auth.token },
      body: JSON.stringify(order)
    });
    if (!res.ok) throw new Error('Server error');
    const data = await res.json();
    alert('Order placed! Order ID: ' + (data.saved?._id || 'n/a'));
    cart = [];
    saveCart();
    renderCart();
    document.getElementById('customer-name').value = '';
    document.getElementById('customer-email').value = '';
    document.getElementById('customer-address').value = '';
    // Refresh user orders after placing order
    if (auth?.user && !(auth.user.role === 'Admin' || auth.user.role === 'admin')) {
      renderUserOrders();
    }
  } catch (err) {
    console.error(err);
    alert('There was an error placing the order.');
  }
});

// Login using backend
const loginModalEl = document.getElementById('loginModal');
const loginModal = new bootstrap.Modal(loginModalEl);
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value.trim();
  const errorMsg = document.getElementById('login-error-message');
  const submitBtn = document.getElementById('login-submit-btn');
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  
  // Hide previous errors
  errorMsg.classList.add('d-none');
  
  if (!email || !password) {
    showLoginError('Please provide both email and password');
    shakeInputs([emailInput, passwordInput]);
    return;
  }

  // Add loading state
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Signing in...';

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');

    auth = { token: data.token, user: data.user };
    localStorage.setItem('auth', JSON.stringify(auth));
    loginModal.hide();
    updateAuthUI();
    // Show welcome message
    showWelcomeMessage(data.user);
    // fetch server products after login
    const list = await fetchProductsFromServer();
    renderProducts(list);
    // Clear form
    document.getElementById('login-form').reset();
  } catch (err) {
    console.error(err);
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Sign in';
    
    if (err.message.includes('Failed to fetch') || err.message.includes('ERR_CONNECTION_REFUSED')) {
      showLoginError('Cannot connect to server. Please make sure the backend server is running on http://localhost:5000');
    } else {
      const errorText = err.message.toLowerCase();
      if (errorText.includes('invalid') || errorText.includes('incorrect') || errorText.includes('wrong') || errorText.includes('credentials')) {
        showLoginError('Invalid email or password. Please check your credentials and try again.');
        shakeInputs([emailInput, passwordInput]);
        passwordInput.value = ''; // Clear password on error
      } else {
        showLoginError('Login failed: ' + (err.message || 'Unknown error'));
      }
    }
  }
});

function showLoginError(message) {
  const errorMsg = document.getElementById('login-error-message');
  errorMsg.textContent = message;
  errorMsg.classList.remove('d-none');
}

function shakeInputs(inputs) {
  inputs.forEach(input => {
    input.classList.add('shake-input');
    setTimeout(() => input.classList.remove('shake-input'), 500);
  });
}

// Register modal logic
const registerModalEl = document.getElementById('registerModal');
const registerModal = new bootstrap.Modal(registerModalEl);

// Add a small register button near login
(function addRegisterLink() {
  const authWrap = document.getElementById('auth-area');
  const btn = document.createElement('button');
  btn.className = 'btn btn-link btn-sm text-decoration-none me-2';
  btn.innerText = 'Register';
  btn.addEventListener('click', () => registerModal.show());
  // insert before login button
  authWrap.insertBefore(btn, authWrap.firstChild);
})();

// Register form submit
document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value.trim();
  const role = document.getElementById('register-role').value;
  const errorMsg = document.getElementById('register-error-message');
  const submitBtn = document.getElementById('register-submit-btn');
  const nameInput = document.getElementById('register-name');
  const emailInput = document.getElementById('register-email');
  const passwordInput = document.getElementById('register-password');
  
  // Hide previous errors
  errorMsg.classList.add('d-none');

  if (!name || !email || !password) {
    showRegisterError('Please fill in all fields');
    shakeInputs([nameInput, emailInput, passwordInput].filter(i => !i.value.trim()));
    return;
  }
  if (password.length < 6) {
    showRegisterError('Password must be at least 6 characters long');
    shakeInputs([passwordInput]);
    return;
  }

  // Add loading state
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating account...';

  try {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Registration failed');

    alert('Registered successfully. Please sign in.');
    registerModal.hide();

    // Open login modal and prefill email so user can log in
    document.getElementById('login-email').value = email;
    document.getElementById('login-password').value = '';
    loginModal.show();
    document.getElementById('register-form').reset();

  } catch (err) {
    console.error(err);
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Create account';
    
    if (err.message.includes('Failed to fetch') || err.message.includes('ERR_CONNECTION_REFUSED')) {
      showRegisterError('Cannot connect to server. Please make sure the backend server is running on http://localhost:5000');
    } else {
      const errorText = err.message.toLowerCase();
      if (errorText.includes('email') && errorText.includes('exist')) {
        showRegisterError('This email is already registered. Please use a different email or try logging in.');
        shakeInputs([emailInput]);
      } else {
        showRegisterError('Registration failed: ' + (err.message || 'Unknown error'));
      }
    }
  }
});

function showRegisterError(message) {
  const errorMsg = document.getElementById('register-error-message');
  errorMsg.textContent = message;
  errorMsg.classList.remove('d-none');
}

// Attach login button to show modal
function attachLoginButtons() {
  const btn = document.getElementById('login-btn');
  if (btn) btn.addEventListener('click', () => loginModal.show());
}

function setAdminView(isAdmin) {
  // hide/show About and Contact nav links
  const navAbout = document.getElementById('nav-about');
  const navContact = document.getElementById('nav-contact');
  if (navAbout) navAbout.style.display = isAdmin ? 'none' : '';
  if (navContact) navContact.style.display = isAdmin ? 'none' : '';

  // ensure the sections are hidden for admin
  const aboutSec = document.getElementById('about-section');
  const contactSec = document.getElementById('contact-section');
  if (aboutSec) aboutSec.classList.toggle('d-none', isAdmin || aboutSec.classList.contains('d-none'));
  if (contactSec) contactSec.classList.toggle('d-none', isAdmin || contactSec.classList.contains('d-none'));

  // If admin, focus on admin section by switching view
  if (isAdmin) showSection('products');
}

function updateAuthUI() {
  const cartBtn = document.getElementById('cart-btn');
  
  if (auth?.user) {
    authArea.innerHTML = `\n      <span class="me-2">Hello, <strong>${auth.user.name || auth.user.email}</strong></span>\n      <button class="btn btn-outline-secondary btn-sm" id="logout-btn">Log out</button>\n    `;
    document.getElementById('logout-btn').addEventListener('click', async () => {
      auth = null; localStorage.removeItem('auth'); updateAuthUI();
      // after logout, fall back to local products
      showAdminSection(false);
      setAdminView(false);
      renderProducts(productsLocal);
      // Hide user orders section and nav link
      document.getElementById('user-orders-section').classList.add('d-none');
      const navMyOrders = document.getElementById('nav-my-orders');
      if (navMyOrders) navMyOrders.classList.add('d-none');
    });

    // show admin section when role is Admin
    const isAdmin = auth.user.role === 'Admin' || auth.user?.role === 'admin';
    showAdminSection(isAdmin);
    setAdminView(isAdmin);
    
    // Hide cart button for admins (they can't add to cart)
    if (cartBtn) {
      cartBtn.style.display = isAdmin ? 'none' : '';
    }
    
    // Show "My Orders" nav link for regular users (not admins)
    const navMyOrders = document.getElementById('nav-my-orders');
    if (navMyOrders) {
      navMyOrders.classList.toggle('d-none', isAdmin);
    }
    
    if (isAdmin) {
      // load admin products into admin UI
      renderAdminProducts();
      // load admin orders into admin UI
      renderAdminOrders();
    } else {
      // Load user orders for regular users
      renderUserOrders();
    }
  } else {
    authArea.innerHTML = `<button class="btn btn-primary btn-sm" id="login-btn">Log in</button>`;
    attachLoginButtons();
    showAdminSection(false);
    setAdminView(false);
    // Show cart button for non-logged in users
    if (cartBtn) {
      cartBtn.style.display = '';
    }
    // Hide user orders section and nav link
    document.getElementById('user-orders-section').classList.add('d-none');
    const navMyOrders = document.getElementById('nav-my-orders');
    if (navMyOrders) navMyOrders.classList.add('d-none');
  }
}

// Navigation handling
document.getElementById('nav-products').addEventListener('click', (e) => { e.preventDefault(); showSection('products'); });
document.getElementById('nav-about').addEventListener('click', (e) => { e.preventDefault(); showSection('about'); });
document.getElementById('nav-contact').addEventListener('click', (e) => { e.preventDefault(); showSection('contact'); });
const navMyOrders = document.getElementById('nav-my-orders');
if (navMyOrders) {
  navMyOrders.addEventListener('click', (e) => { e.preventDefault(); showSection('my-orders'); });
}
document.getElementById('nav-home').addEventListener('click', (e) => { e.preventDefault(); showSection('products'); });

function showSection(name) {
  document.getElementById('products-section').classList.toggle('d-none', name !== 'products');
  document.getElementById('about-section').classList.toggle('d-none', name !== 'about');
  document.getElementById('contact-section').classList.toggle('d-none', name !== 'contact');
  const userOrdersSection = document.getElementById('user-orders-section');
  if (userOrdersSection) {
    userOrdersSection.classList.toggle('d-none', name !== 'my-orders');
    if (name === 'my-orders' && auth?.user) {
      renderUserOrders(); // Refresh orders when viewing
    }
  }
  cartSectionEl.classList.add('d-none');
}

// cart button toggles cart section
cartBtn.addEventListener('click', () => {
  cartSectionEl.classList.toggle('d-none');
  cartSectionEl.scrollIntoView({ behavior: 'smooth' });
});

// Search and sort
document.getElementById('search-input').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  const source = serverProducts || productsLocal;
  const filtered = source.filter(p => (p.name || '').toLowerCase().includes(q) || (p.desc || '').toLowerCase().includes(q));
  renderProducts(filtered);
});

document.getElementById('sort-select').addEventListener('change', (e) => {
  const v = e.target.value;
  let arr = [...(serverProducts || productsLocal)];
  if (v === 'price-asc') arr.sort((a,b)=>a.price-b.price);
  if (v === 'price-desc') arr.sort((a,b)=>b.price-a.price);
  if (v === 'alpha') arr.sort((a,b)=>a.name.localeCompare(b.name));
  renderProducts(arr);
});

// Contact form demo
document.getElementById('contact-form').addEventListener('submit', (e) => {
  e.preventDefault();
  alert('Thanks for contacting us! We will reply soon.');
  document.getElementById('contact-name').value = '';
  document.getElementById('contact-email').value = '';
  document.getElementById('contact-message').value = '';
});

// Admin functionality: show admin section for Admin role
async function fetchProductsForAdmin() {
  try {
    if (!auth?.token) return [];
    const res = await fetch(`${API_BASE}/products`, { headers: { 'Authorization': 'Bearer ' + auth.token } });
    if (!res.ok) throw new Error('Failed to fetch admin products');
    const data = await res.json();
    return data;
  } catch (err) {
    console.error('Admin fetch error', err);
    return productsLocal;
  }
}

function showAdminSection(show) {
  document.getElementById('admin-section').classList.toggle('d-none', !show);
}

async function loadProductToEdit(id) {
  try {
    const list = await fetchProductsForAdmin();
    const p = (list || []).find(x => String(x._id || x.id) === String(id));
    if (!p) { showToast('Product not found'); return; }
    document.getElementById('admin-product-id').value = p._id || p.id || '';
    document.getElementById('admin-name').value = p.name || '';
    document.getElementById('admin-price').value = p.price || '';
    document.getElementById('admin-desc').value = p.description || p.desc || '';
    const preview = document.getElementById('admin-image-preview');
    if (p.imageUrl) { preview.src = p.imageUrl; preview.style.display = 'block'; } else { preview.src = ''; preview.style.display = 'none'; }
    // visual highlight
    const formCard = document.querySelector('#admin-product-form').closest('.card');
    if (formCard) { formCard.classList.add('admin-highlight'); setTimeout(() => formCard.classList.remove('admin-highlight'), 900); }
    document.getElementById('admin-product-form').scrollIntoView({ behavior: 'smooth' });
  } catch (err) { console.error(err); showToast('Failed to load product'); }
}

function previewAdminImage(e) {
  const preview = document.getElementById('admin-image-preview');
  const file = e.target.files && e.target.files[0];
  if (file) {
    preview.src = URL.createObjectURL(file);
    preview.style.display = 'block';
  } else {
    preview.src = '';
    preview.style.display = 'none';
  }
}

async function deleteSelectedAdmin() {
  const checks = Array.from(document.querySelectorAll('.admin-select:checked'));
  if (!checks.length) { showToast('No products selected'); return; }
  if (!confirm(`Delete ${checks.length} selected products?`)) return;
  
  // Animate selected rows
  checks.forEach(check => {
    const row = check.closest('tr');
    if (row) row.classList.add('deleting-row');
  });
  
  try {
    const ids = checks.map(c => c.dataset.id);
    for (const id of ids) {
      await fetch(`${API_BASE}/products/${id}`, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + auth.token } });
    }
    
    showAdminSuccessAnimation(`${checks.length} products deleted successfully! 🗑️`, 'delete');
    showToast('Selected products deleted');
    
    setTimeout(async () => {
      renderAdminProducts();
      const list = await fetchProductsFromServer(); 
      renderProducts(list);
    }, 500);
  } catch (err) { 
    console.error(err); 
    showToast('Failed to delete selected'); 
  }
}

async function exportAdminCSV() {
  const list = await fetchProductsForAdmin();
  if (!list || !list.length) { showToast('No products to export'); return; }
  const rows = [['id','name','price','description','imageUrl']];
  list.forEach(p => rows.push([p._id || p.id || '', `"${(p.name||'').replace(/"/g,'""')}"`, p.price || '', `"${(p.description||p.desc||'').replace(/"/g,'""')}"`, p.imageUrl || '']));
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'products_export.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

async function renderAdminProducts() {
  const list = await fetchProductsForAdmin();
  const container = document.getElementById('admin-products-list');
  container.innerHTML = '';

  // toolbar
  const toolbar = document.createElement('div');
  toolbar.className = 'd-flex justify-content-between align-items-center mb-2';
  toolbar.innerHTML = `
    <div>
      <button id="admin-select-all" class="btn btn-sm btn-outline-secondary me-2">Select all</button>
      <button id="admin-delete-selected" class="btn btn-sm btn-danger me-2">Delete selected</button>
      <button id="admin-export-csv" class="btn btn-sm btn-outline-primary">Export CSV</button>
    </div>
    <div><button id="admin-refresh" class="btn btn-sm btn-secondary">Refresh</button></div>
  `;
  container.appendChild(toolbar);

  if (!list || !list.length) {
    const empty = document.createElement('p'); empty.className = 'text-muted'; empty.innerText = 'No products found.';
    container.appendChild(empty);
    return;
  }

  // Create a responsive table with selection checkboxes for admin CRUD
  const table = document.createElement('table');
  table.className = 'table table-striped';
  table.innerHTML = `
    <thead>
      <tr>
        <th style="width:4%"><input id="admin-master-select" type="checkbox"></th>
        <th style="width:46%">Name</th>
        <th style="width:20%">Price</th>
        <th style="width:30%">Actions</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;

  const tbody = table.querySelector('tbody');
  (list || []).forEach(p => {
    const id = p._id || p.id || '';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input class="admin-select" type="checkbox" data-id="${id}"></td>
      <td>${p.name}</td>
      <td>$${Number(p.price).toFixed(2)}</td>
      <td>
        <button class="btn btn-sm btn-primary me-2" data-action="edit" data-id="${id}">Edit</button>
        <button class="btn btn-sm btn-danger me-2" data-action="del" data-id="${id}">Delete</button>
        <button class="btn btn-sm btn-outline-secondary" data-action="preview" data-id="${id}">Preview</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  container.appendChild(table);

  // toolbar wiring
  document.getElementById('admin-select-all').addEventListener('click', () => {
    document.querySelectorAll('.admin-select').forEach(ch => ch.checked = true);
  });
  document.getElementById('admin-delete-selected').addEventListener('click', deleteSelectedAdmin);
  document.getElementById('admin-export-csv').addEventListener('click', exportAdminCSV);
  document.getElementById('admin-refresh').addEventListener('click', () => { renderAdminProducts(); showToast('Refreshed'); });
  document.getElementById('admin-master-select').addEventListener('change', (e) => {
    document.querySelectorAll('.admin-select').forEach(ch => ch.checked = e.target.checked);
  });

  // attach edit/delete handlers
  container.querySelectorAll('button[data-action]').forEach(b => {
    const id = b.dataset.id;
    if (b.dataset.action === 'edit') b.addEventListener('click', () => loadProductToEdit(id));
    if (b.dataset.action === 'del') b.addEventListener('click', () => deleteProductAdmin(id));
    if (b.dataset.action === 'preview') b.addEventListener('click', () => {
      // open quick preview modal (simple alert for now)
      const p = (list || []).find(x => String(x._id || x.id) === String(id));
      if (!p) return showToast('Product not found');
      alert(`${p.name}\n\n${p.description || ''}\n\nPrice: $${Number(p.price).toFixed(2)}`);
    });
  });
}

// attach preview handler for admin image input
const adminImageInput = document.getElementById('admin-image');
if (adminImageInput) adminImageInput.addEventListener('change', previewAdminImage);

// update deleteProductAdmin and admin form submit to use showToast and pulse effect
async function deleteProductAdmin(id) {
  if (!confirm('Delete product?')) return;
  
  // Find the row to animate
  const deleteBtn = document.querySelector(`button[data-id="${id}"][data-action="del"]`);
  const row = deleteBtn ? deleteBtn.closest('tr') : null;
  if (row) {
    row.classList.add('deleting-row');
  }
  
  try {
    const res = await fetch(`${API_BASE}/products/${id}`, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + auth.token } });
    if (!res.ok) throw new Error('Delete failed');
    
    // Show success animation
    showAdminSuccessAnimation('Product deleted successfully!', 'delete');
    showToast('Product deleted');
    
    // Wait for animation then refresh
    setTimeout(async () => {
      renderAdminProducts();
      const list = await fetchProductsFromServer();
      renderProducts(list);
    }, 500);
  } catch (err) { 
    console.error(err); 
    if (row) row.classList.remove('deleting-row');
    showToast('Delete failed'); 
  }
}

// Admin product form submit
document.getElementById('admin-product-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!auth?.token) { alert('Admin only'); return; }
  const id = document.getElementById('admin-product-id').value.trim();
  const name = document.getElementById('admin-name').value.trim();
  const price = document.getElementById('admin-price').value;
  const desc = document.getElementById('admin-desc').value.trim();
  const imageInput = document.getElementById('admin-image');
  const isEdit = !!id;

  const formData = new FormData();
  formData.append('name', name);
  formData.append('description', desc);
  formData.append('price', price);
  if (imageInput.files[0]) formData.append('image', imageInput.files[0]);

  // Add loading state
  const saveBtn = document.getElementById('admin-save-btn');
  const originalText = saveBtn.innerHTML;
  saveBtn.disabled = true;
  saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';

  try {
    const url = id ? `${API_BASE}/products/${id}` : `${API_BASE}/products`;
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: { 'Authorization': 'Bearer ' + auth.token }, body: formData });
    if (!res.ok) throw new Error('Save failed');
    
    // Show success animation
    showAdminSuccessAnimation(
      isEdit ? 'Product updated successfully! 🎉' : 'Product added successfully! ✨', 
      isEdit ? 'update' : 'add'
    );
    
    // Animate form card
    const formCard = document.querySelector('#admin-product-form').closest('.card');
    if (formCard) {
      formCard.classList.add('success-flash');
      setTimeout(() => formCard.classList.remove('success-flash'), 1000);
    }
    
    showToast(isEdit ? 'Product updated' : 'Product added');
    document.getElementById('admin-product-form').reset();
    document.getElementById('admin-product-id').value = '';
    
    // Refresh with animation
    setTimeout(async () => {
      renderAdminProducts();
      const list = await fetchProductsFromServer();
      renderProducts(list);
    }, 500);
  } catch (err) { 
    console.error(err); 
    showToast('Save failed'); 
  } finally {
    saveBtn.disabled = false;
    saveBtn.innerHTML = originalText;
  }
});

// Show admin success animation
function showAdminSuccessAnimation(message, type = 'add') {
  const animation = document.createElement('div');
  animation.className = `admin-success-animation admin-${type}-animation`;
  animation.innerHTML = `
    <div class="success-animation-content">
      <div class="success-icon-large">${type === 'delete' ? '🗑️' : type === 'update' ? '✏️' : '✨'}</div>
      <div class="success-message">${message}</div>
    </div>
  `;
  document.body.appendChild(animation);
  
  // Trigger animation
  setTimeout(() => animation.classList.add('show'), 10);
  
  // Remove after animation
  setTimeout(() => {
    animation.classList.remove('show');
    setTimeout(() => animation.remove(), 500);
  }, 2000);
}

// cancel button clears form
document.getElementById('admin-cancel-btn').addEventListener('click', () => {
  document.getElementById('admin-product-form').reset();
  document.getElementById('admin-product-id').value = '';
});

// Add product button behavior
const adminAddBtn = document.getElementById('admin-add-btn');
if (adminAddBtn) adminAddBtn.addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('admin-product-form').reset();
  document.getElementById('admin-product-id').value = '';
  // scroll to admin form
  document.getElementById('admin-product-form').scrollIntoView({ behavior: 'smooth' });
});

// Admin orders: fetch, render, update status
async function fetchOrdersForAdmin() {
  if (!auth?.token) return [];
  const headers = { 'Authorization': 'Bearer ' + auth.token };
  const tried = [
    `${API_BASE}/order/orders`,
    `${API_BASE}/order`,
    `${API_BASE}/orders`,
    `${API_BASE}/order/getAll`,
  ];
  for (const url of tried) {
    try {
      const res = await fetch(url, { headers });
      if (!res.ok) continue;
      const data = await res.json();
      // normalize: ensure array of orders
      return Array.isArray(data) ? data : (data.orders || data.data || []);
    } catch (err) {
      // try next
    }
  }
  console.error('Failed to fetch orders from any known endpoint');
  return [];
}

async function updateOrderStatus(orderId, status) {
  if (!auth?.token) { showToast('Admin only'); return false; }
  const headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + auth.token };
  const tried = [
    `${API_BASE}/order/${orderId}`,
    `${API_BASE}/orders/${orderId}`,
    `${API_BASE}/order/update/${orderId}`,
  ];
  for (const url of tried) {
    try {
      const res = await fetch(url, { method: 'PUT', headers, body: JSON.stringify({ status }) });
      if (!res.ok) continue;
      return true;
    } catch (err) {
      // try next
    }
  }
  return false;
}

async function renderAdminOrders() {
  const container = document.getElementById('admin-orders-list') || document.createElement('div');
  container.id = 'admin-orders-list';
  container.innerHTML = '';

  const orders = await fetchOrdersForAdmin();
  if (!orders || !orders.length) {
    container.innerHTML = '<p class="text-muted">No orders found.</p>';
    const parent = document.getElementById('admin-section');
    if (parent && !parent.contains(container)) parent.appendChild(container);
    return;
  }

  const table = document.createElement('table');
  table.className = 'table table-bordered table-sm mt-3';
  table.innerHTML = `
    <thead>
      <tr>
        <th>Order ID</th>
        <th>Customer</th>
        <th>Email</th>
        <th>Items</th>
        <th>Total</th>
        <th>Status</th>
        <th>Created</th>
        <th>Action</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;

  const tbody = table.querySelector('tbody');
  orders.forEach(o => {
    const id = o._id || o.id || o.orderId || '';
    const customer = o.name || (o.user && (o.user.name || o.user.email)) || '—';
    const email = o.email || (o.user && o.user.email) || '—';
    const total = Number(o.total || o.amount || 0).toFixed(2);
    const status = o.status || 'Pending';
    const items = (o.items || []).map(i => `${i.name || i.productName || i.title || ''} x${i.qty || i.quantity || 1}`).join('<br>');

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="max-width:140px;overflow:auto">${id}</td>
      <td>${customer}</td>
      <td>${email}</td>
      <td style="min-width:160px">${items}</td>
      <td>$${total}</td>
      <td>
        <select class="form-select form-select-sm order-status-select" data-id="${id}">
          <option value="Pending">Pending</option>
          <option value="Processing">Processing</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </td>
      <td>${new Date(o.createdAt || o.created || Date.now()).toLocaleString()}</td>
      <td><button class="btn btn-sm btn-primary refresh-order" data-id="${id}">Refresh</button></td>
    `;
    tbody.appendChild(tr);
    // set select value
    const sel = tr.querySelector('.order-status-select');
    if (sel) sel.value = status;
  });

  container.appendChild(table);
  const parent = document.getElementById('admin-section');
  if (parent && !parent.contains(container)) parent.appendChild(container);

  // attach change handlers
  container.querySelectorAll('.order-status-select').forEach(sel => {
    sel.addEventListener('change', async (e) => {
      const id = sel.dataset.id;
      const newStatus = sel.value;
      const ok = await updateOrderStatus(id, newStatus);
      if (ok) { showToast('Order status updated'); renderAdminOrders(); }
      else { showToast('Failed to update status'); }
    });
  });

  container.querySelectorAll('.refresh-order').forEach(btn => {
    btn.addEventListener('click', async () => { renderAdminOrders(); showToast('Orders refreshed'); });
  });
}

// Toast notification function
function showToast(message) {
  let toast = document.getElementById('toast-msg');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast-msg';
    toast.className = 'toast-msg';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Fetch and render user orders
async function renderUserOrders() {
  if (!auth?.token) return;
  
  const container = document.getElementById('user-orders-list');
  if (!container) return;
  
  const isAdmin = auth?.user && (auth.user.role === 'Admin' || auth.user.role === 'admin');
  if (isAdmin) return; // Don't show user orders for admins
  
  try {
    const res = await fetch(`${API_BASE}/order/my-orders`, {
      headers: { 'Authorization': 'Bearer ' + auth.token }
    });
    
    if (!res.ok) throw new Error('Failed to fetch orders');
    const orders = await res.json();
    
    container.innerHTML = '';
    
    if (!orders || orders.length === 0) {
      container.innerHTML = `
        <div class="col-12">
          <div class="alert alert-info">
            <h5>No orders yet</h5>
            <p>You haven't placed any orders. Start shopping to see your orders here!</p>
          </div>
        </div>
      `;
      return;
    }
    
    orders.forEach(order => {
      const orderId = order._id || order.id || 'N/A';
      const status = order.status || 'Pending';
      const total = Number(order.total || 0).toFixed(2);
      const createdAt = new Date(order.createdAt || order.created || Date.now()).toLocaleString();
      const items = (order.items || []).map(i => 
        `<div class="mb-1"><strong>${i.name || i.productName || 'Item'}</strong> - Qty: ${i.qty || i.quantity || 1} - $${Number(i.price || 0).toFixed(2)}</div>`
      ).join('');
      
      // Status badge color
      let statusClass = 'secondary';
      const statusLower = (status || '').toLowerCase();
      if (statusLower.includes('completed') || statusLower === 'completed') statusClass = 'success';
      else if (statusLower.includes('processing') || statusLower === 'processing') statusClass = 'primary';
      else if (statusLower.includes('cancelled') || statusLower === 'cancelled') statusClass = 'danger';
      else if (statusLower.includes('pending') || statusLower === 'pending') statusClass = 'warning';
      
      const orderCard = document.createElement('div');
      orderCard.className = 'col-md-6 mb-4';
      const canReorder = statusLower.includes('completed') || statusLower.includes('cancelled');
      orderCard.innerHTML = `
        <div class="card h-100 shadow-sm order-card">
          <div class="card-header d-flex justify-content-between align-items-center">
            <strong>Order #${orderId.substring(0, 8)}</strong>
            <span class="badge bg-${statusClass}">${status}</span>
          </div>
          <div class="card-body">
            <p class="mb-2"><strong>Date:</strong> ${createdAt}</p>
            <p class="mb-2"><strong>Items:</strong></p>
            <div class="mb-3">${items}</div>
            <p class="mb-2"><strong>Total:</strong> <span class="text-primary fw-bold">$${total}</span></p>
            ${order.address ? `<p class="mb-2"><small class="text-muted"><strong>Delivery Address:</strong> ${order.address}</small></p>` : ''}
            ${order.email ? `<p class="mb-2"><small class="text-muted"><strong>Email:</strong> ${order.email}</small></p>` : ''}
            <div class="mt-3 d-flex gap-2 flex-wrap">
              <button class="btn btn-sm btn-outline-primary view-order-details" data-order-id="${orderId}">
                📋 View Details
              </button>
              ${canReorder ? `<button class="btn btn-sm btn-primary reorder-btn" data-order-id="${orderId}">
                🛒 Reorder
              </button>` : ''}
              ${statusLower.includes('pending') || statusLower.includes('processing') ? `
              <button class="btn btn-sm btn-outline-danger cancel-order-btn" data-order-id="${orderId}">
                ❌ Cancel Order
              </button>
              ` : ''}
            </div>
          </div>
        </div>
      `;
      container.appendChild(orderCard);
      
      // Attach event listeners
      const viewBtn = orderCard.querySelector('.view-order-details');
      if (viewBtn) {
        viewBtn.addEventListener('click', () => showOrderDetails(order));
      }
      
      const reorderBtn = orderCard.querySelector('.reorder-btn');
      if (reorderBtn) {
        reorderBtn.addEventListener('click', () => reorderItems(order));
      }
      
      const cancelBtn = orderCard.querySelector('.cancel-order-btn');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => cancelOrder(orderId));
      }
    });
  } catch (err) {
    console.error('Error fetching user orders:', err);
    container.innerHTML = `
      <div class="col-12">
        <div class="alert alert-warning">
          <h5>Error loading orders</h5>
          <p>Unable to fetch your orders. Please try refreshing.</p>
        </div>
      </div>
    `;
  }
}

// Refresh orders button handler
const refreshOrdersBtn = document.getElementById('refresh-orders-btn');
if (refreshOrdersBtn) {
  refreshOrdersBtn.addEventListener('click', () => {
    const icon = document.getElementById('refresh-icon');
    if (icon) {
      icon.style.animation = 'spin 0.6s linear';
      setTimeout(() => {
        icon.style.animation = '';
      }, 600);
    }
    renderUserOrders();
    showToast('Orders refreshed');
  });
}

// Show order details in a modal
function showOrderDetails(order) {
  const items = (order.items || []).map(i => 
    `<tr>
      <td>${i.name || i.productName || 'Item'}</td>
      <td>${i.qty || i.quantity || 1}</td>
      <td>$${Number(i.price || 0).toFixed(2)}</td>
      <td>$${Number((i.price || 0) * (i.qty || i.quantity || 1)).toFixed(2)}</td>
    </tr>`
  ).join('');
  
  const details = `
    <div class="order-details-modal">
      <h5>Order #${(order._id || order.id || 'N/A').substring(0, 8)}</h5>
      <p><strong>Status:</strong> <span class="badge bg-${getStatusClass(order.status)}">${order.status || 'Pending'}</span></p>
      <p><strong>Date:</strong> ${new Date(order.createdAt || order.created || Date.now()).toLocaleString()}</p>
      <p><strong>Total:</strong> $${Number(order.total || 0).toFixed(2)}</p>
      ${order.address ? `<p><strong>Address:</strong> ${order.address}</p>` : ''}
      ${order.email ? `<p><strong>Email:</strong> ${order.email}</p>` : ''}
      <hr>
      <h6>Items:</h6>
      <table class="table table-sm">
        <thead>
          <tr>
            <th>Item</th>
            <th>Quantity</th>
            <th>Price</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>${items}</tbody>
      </table>
    </div>
  `;
  alert(details.replace(/<[^>]*>/g, '\n').replace(/\n+/g, '\n').trim());
}

function getStatusClass(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('completed')) return 'success';
  if (s.includes('processing')) return 'primary';
  if (s.includes('cancelled')) return 'danger';
  if (s.includes('pending')) return 'warning';
  return 'secondary';
}

// Reorder items - add them back to cart
function reorderItems(order) {
  if (!order.items || order.items.length === 0) {
    showToast('No items to reorder');
    return;
  }
  
  const itemsToAdd = order.items.map(item => ({
    id: item.id || item.productId || '',
    name: item.name || item.productName || 'Item',
    price: Number(item.price || 0),
    qty: item.qty || item.quantity || 1
  }));
  
  itemsToAdd.forEach(item => {
    const existing = cart.find(i => String(i.id) === String(item.id));
    if (existing) {
      existing.qty += item.qty;
    } else {
      cart.push({ id: item.id, name: item.name, price: item.price, qty: item.qty });
    }
  });
  
  saveCart();
  renderCart();
  showToast(`Added ${itemsToAdd.length} item(s) to cart!`);
  
  // Show cart section
  cartSectionEl.classList.remove('d-none');
  cartSectionEl.scrollIntoView({ behavior: 'smooth' });
}

// Cancel order
async function cancelOrder(orderId) {
  if (!confirm('Are you sure you want to cancel this order?')) return;
  
  try {
    // Note: This would require a backend endpoint to cancel orders
    // For now, we'll just show a message
    showToast('Order cancellation feature coming soon. Please contact support.');
    // In a real implementation, you would call:
    // const res = await fetch(`${API_BASE}/order/${orderId}/cancel`, {
    //   method: 'PUT',
    //   headers: { 'Authorization': 'Bearer ' + auth.token }
    // });
  } catch (err) {
    console.error(err);
    showToast('Failed to cancel order');
  }
}

// Welcome message function
function showWelcomeMessage(user) {
  // Remove any existing welcome message
  const existing = document.querySelector('.welcome-message');
  if (existing) existing.remove();

  const isAdmin = user && (user.role === 'Admin' || user.role === 'admin');
  const userName = user?.name || user?.email || 'Champion';
  
  // Different messages for users and admins
  const messages = isAdmin 
    ? {
        icon: '⚡',
        title: `Welcome Back, ${userName}!`,
        subtitle: 'Ready to forge greatness? Let\'s manage the gym!'
      }
    : {
        icon: '💪',
        title: `Welcome Back, ${userName}!`,
        subtitle: 'Time to forge your strength! Let\'s get those gains!'
      };

  const welcomeEl = document.createElement('div');
  welcomeEl.className = 'welcome-message';
  welcomeEl.innerHTML = `
    <span class="welcome-icon">${messages.icon}</span>
    <h3>${messages.title}</h3>
    <p>${messages.subtitle}</p>
  `;
  
  document.body.appendChild(welcomeEl);
  
  // Trigger animation
  setTimeout(() => welcomeEl.classList.add('show'), 100);
  
  // Auto-hide after 4 seconds
  setTimeout(() => {
    welcomeEl.classList.remove('show');
    setTimeout(() => welcomeEl.remove(), 500);
  }, 4000);
}

// Add button click effects globally
document.addEventListener('click', (e) => {
  if (e.target.matches('button, .btn, [role="button"]')) {
    const btn = e.target.closest('button, .btn, [role="button"]');
    if (btn && !btn.disabled && !btn.classList.contains('no-click-effect')) {
      btn.classList.add('btn-click-effect');
      setTimeout(() => {
        btn.classList.remove('btn-click-effect');
      }, 200);
    }
  }
});

// Initialize
initProductModal(); // Initialize product modal
setupProductModalListeners(); // Setup product modal event listeners
updateAuthUI();
fetchProductsFromServer().then(list => renderProducts(list)).catch(() => renderProducts(productsLocal));
renderCart();
showSection('products');

// Wire 'Create account' link inside login modal to open register modal
const openRegisterLink = document.getElementById('open-register-from-login');
if (openRegisterLink) openRegisterLink.addEventListener('click', (e) => { e.preventDefault(); loginModal.hide(); registerModal.show(); });
