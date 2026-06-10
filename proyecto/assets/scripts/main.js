// ============================================================
// assets/scripts/main.js
// FRUVER ERP — Lógica Principal de la Tienda (Frontend)
// Controla el comportamiento de la interfaz de usuario para clientes:
// Carrito, Temas (Dark/Light), Reseñas y Navegación Dinámica.
// ============================================================

// Variables Globales de Estado
let cart = [];
let allProducts = [];

// INICIALIZACIÓN: Se dispara cuando el navegador termina de cargar el HTML
document.addEventListener('DOMContentLoaded', () => {
    applyTheme(); // Aplica el tema guardado (claro/oscuro o atardecer)
    updateNavigation(); // Actualiza los botones de sesión (login/logout/admin)
    
    if (document.getElementById('products-grid')) fetchProducts(); // Carga productos si está en la página principal
    if (document.getElementById('cart-items')) loadCartFromStorage(); // Carga carrito si está en la página del carrito
    loadReviews(); // Carga las reseñas de la tienda
});

// Dynamic Navigation & Session
function updateNavigation() {
    const session = JSON.parse(localStorage.getItem('fruver_session'));
    const authLinks = document.querySelectorAll('.auth-link');
    const navList = document.querySelector('.main-nav ul');
    
    if (session && navList) {
        // Hide login/register
        authLinks.forEach(link => link.style.display = 'none');
        
        // Add Admin Link if admin or super_admin
        if (session.role === 'admin' || session.role === 'super_admin') {
            const adminLi = document.createElement('li');
            adminLi.innerHTML = `<a href="admin.html" style="color:var(--secondary-color);">Panel Admin</a>`;
            navList.insertBefore(adminLi, navList.lastElementChild);
        }

        // Add user greeting and logout
        const userLi = document.createElement('li');
        userLi.innerHTML = `<a href="#" style="color:var(--primary-color);"><b>Hola, ${session.nombre}</b></a>`;
        
        const logoutLi = document.createElement('li');
        logoutLi.innerHTML = `<a href="#" onclick="logoutUser('${session.nombre}')">Cerrar Sesión</a>`;
        
        navList.insertBefore(userLi, navList.lastElementChild);
        navList.insertBefore(logoutLi, navList.lastElementChild);
    }
}

function logoutUser(nombre) {
    if (confirm(`¿Está seguro señor ${nombre}?`)) {
        localStorage.removeItem('fruver_session');
        window.location.href = 'index.html'; // Redirect to home so auth links restore
    }
}

// Themes
function applyTheme() {
    const isDark = localStorage.getItem('fruver_dark_mode') === 'true';
    if (isDark) {
        document.body.classList.add('dark-theme');
    } else {
        document.body.classList.remove('dark-theme');
    }
    updateThemeIcon();
}

function toggleTheme() {
    const isDark = document.body.classList.contains('dark-theme');
    localStorage.setItem('fruver_dark_mode', !isDark);
    applyTheme();
}

function updateThemeIcon() {
    const btn = document.getElementById('theme-btn');
    if (!btn) return;
    const isDark = document.body.classList.contains('dark-theme');
    btn.innerHTML = isDark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
}

// Reviews Logic
function loadReviews() {
    const reviewsSection = document.getElementById('reviews-container');
    if (!reviewsSection) return; // Only run on pages with the reviews container

    const reviews = JSON.parse(localStorage.getItem('fruver_reviews')) || [
        { nombre: "María", texto: "¡Excelente calidad! Las frutas llegaron súper frescas.", fecha: "2026-03-10" },
        { nombre: "Carlos", texto: "Muy buen servicio y envío rápido.", fecha: "2026-03-12" }
    ];

    reviewsSection.innerHTML = reviews.map(r => `
        <div class="review-card">
            <h4><i class="fa-solid fa-user"></i> ${r.nombre}</h4>
            <p>"${r.texto}"</p>
            <small style="color:var(--text-muted);">${r.fecha}</small>
        </div>
    `).join('');

    const formContainer = document.getElementById('review-form-container');
    const session = JSON.parse(localStorage.getItem('fruver_session'));

    if (session) {
        formContainer.innerHTML = `
            <h3>Déjanos tu opinión</h3>
            <div class="review-form">
                <textarea id="review-text" placeholder="Escribe tu reseña aquí..."></textarea>
                <br>
                <button onclick="submitReview('${session.nombre}')">Enviar Reseña</button>
            </div>
        `;
    } else {
        formContainer.innerHTML = `<p>Para dejar una reseña, por favor <a href="login.html" style="color:var(--primary-color);font-weight:bold;">inicia sesión</a>.</p>`;
    }
}

function submitReview(nombre) {
    const texto = document.getElementById('review-text').value;
    if (!texto.trim()) return alert("La reseña no puede estar vacía.");

    const reviews = JSON.parse(localStorage.getItem('fruver_reviews')) || [
        { nombre: "María", texto: "¡Excelente calidad! Las frutas llegaron súper frescas.", fecha: "2026-03-10" },
        { nombre: "Carlos", texto: "Muy buen servicio y envío rápido.", fecha: "2026-03-12" }
    ];

    reviews.unshift({
        nombre: nombre,
        texto: texto,
        fecha: new Date().toISOString().split('T')[0]
    });

    localStorage.setItem('fruver_reviews', JSON.stringify(reviews));
    loadReviews(); // reload the DOM
}

// ==============================================
// 2. CONEXIÓN Y CARGA DE PRODUCTOS
// Obtiene los productos simulando una llamada al "Backend" en api_mock.js
// ==============================================
async function fetchProducts() {
    try {
        const data = await mockGetProducts(); // Retorna éxito y la lista de JSONs de localStorage
        if (data.success) {
            allProducts = data.data; // Almacenamos todo global
            renderProducts(allProducts); // Pintamos los arrays base en el HTML
        }
    } catch (error) {
        console.error("Error fetching products", error);
        document.getElementById('products-grid').innerHTML = '<p>Error cargando productos.</p>';
    }
}

// Helper para unidades por peso
function isWeightUnit(unit) {
    if (!unit) return false;
    const u = unit.toLowerCase();
    return ['kilo', 'libra', 'onza', 'peso', 'gramo'].includes(u);
}

// Render Products
function renderProducts(products) {
    const grid = document.getElementById('products-grid');
    grid.innerHTML = '';

    if (products.length === 0) {
        grid.innerHTML = '<p>No se encontraron productos.</p>';
        return;
    }

    products.forEach(product => {
        const precio = parseFloat(product.precio);
        const descuento = parseFloat(product.descuento);
        let finalPrice = precio;
        let originalPriceHtml = '';
        let discountBadge = '';

        if (descuento > 0) {
            finalPrice = Math.round(precio - (precio * (descuento / 100)));
            originalPriceHtml = `<span class="original-price">$${precio.toLocaleString('es-CO')}</span>`;
            discountBadge = `<span class="discount-badge">-${descuento}%</span>`;
        }

        const esPeso = isWeightUnit(product.unidad);
        const minVal = esPeso ? "0.1" : "1";
        const stepVal = esPeso ? "0.1" : "1";
        
        const isOutOfStock = parseFloat(product.stock) <= 0;

        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            ${discountBadge}
            <img src="${product.imagen || './assets/imgs/fresas.jpg'}" alt="${product.nombre}" class="product-img">
            <div class="product-info">
                <span class="product-category">${product.tipo}</span>
                <h3 class="product-title">${product.nombre}</h3>
                <div class="product-price-container">
                    ${originalPriceHtml}
                    <span class="final-price">$${finalPrice.toLocaleString('es-CO')} / ${product.unidad || 'unidad'}</span>
                </div>
                
                <div class="quantity-container">
                    <div class="qty-input-wrapper">
                        <label for="qty-${product.id}">Cant:</label>
                        <input type="number" id="qty-${product.id}" class="product-qty-input" 
                            value="1" min="${minVal}" step="${stepVal}" max="${product.stock}" 
                            oninput="updateProductCardPrice(${product.id}, ${finalPrice})">
                    </div>
                    <div class="card-subtotal-display">
                        Total: <span class="subtotal-amount" id="subtotal-${product.id}">$${finalPrice.toLocaleString('es-CO')}</span>
                    </div>
                </div>

                <button class="add-to-cart-btn" 
                    onclick="addToCart(${product.id}, '${product.tipo}')"
                    ${isOutOfStock ? 'disabled' : ''}>
                    <i class="fa-solid ${isOutOfStock ? 'fa-ban' : 'fa-cart-plus'}"></i> 
                    ${isOutOfStock ? 'Agotado' : 'Agregar'}
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Filter products
function filterProducts(type) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    // Usar event de la función en lugar del global implícito
    if (event && event.target) event.target.classList.add('active');

    if (type === 'all') {
        renderProducts(allProducts);
    } else {
        const filtered = allProducts.filter(p => p.tipo === type);
        renderProducts(filtered);
    }
}

// Cart Drawer Toggle
function toggleCart() {
    document.getElementById('cart-drawer').classList.toggle('open');
}

// Update price display on product card
function updateProductCardPrice(id, price) {
    const qtyInput = document.getElementById(`qty-${id}`);
    const subtotalEl = document.getElementById(`subtotal-${id}`);
    if (!qtyInput || !subtotalEl) return;
    
    let qty = parseFloat(qtyInput.value) || 1;
    const minVal = parseFloat(qtyInput.min) || 1;
    if (qty < minVal) qty = minVal;
    
    const total = Math.round(price * qty);
    subtotalEl.innerText = `$${total.toLocaleString('es-CO')}`;
}

// Add to Cart
function addToCart(id, type) {
    const product = allProducts.find(p => p.id == id && p.tipo === type);
    if (!product) return;

    const qtyInput = document.getElementById(`qty-${id}`);
    const quantityToAdd = qtyInput ? (parseFloat(qtyInput.value) || 1) : 1;
    
    if (quantityToAdd <= 0) return alert("Por favor selecciona una cantidad válida.");

    const existingItem = cart.find(item => item.id == id && item.tipo === type);
    
    // To handle float comparisons cleanly
    const prodStock = parseFloat(product.stock);

    if (existingItem) {
        if ((existingItem.quantity + quantityToAdd) <= prodStock) {
            existingItem.quantity = parseFloat((existingItem.quantity + quantityToAdd).toFixed(2));
        } else {
            alert("No hay más stock disponible para este producto o has superado el limite.");
            return;
        }
    } else {
        if (quantityToAdd <= prodStock) {
            cart.push({
                ...product,
                quantity: parseFloat(quantityToAdd.toFixed(2))
            });
        } else {
            alert("La cantidad seleccionada supera el stock disponible.");
            return;
        }
    }

    saveAndRenderCart();
    
    // Reset input after adding
    if (qtyInput) {
        qtyInput.value = qtyInput.min || 1;
        updateProductCardPrice(id, Math.round(product.precio - (product.precio * (product.descuento / 100))));
    }
    
    // Open cart drawer temporarily to show feedback
    document.getElementById('cart-drawer').classList.add('open');
    setTimeout(() => {
        document.getElementById('cart-drawer').classList.remove('open');
    }, 2000);
}

// Update quantity
function updateQuantity(id, type, changeSign) {
    const itemIndex = cart.findIndex(item => item.id == id && item.tipo === type);
    if (itemIndex > -1) {
        const item = cart[itemIndex];
        const isWeight = typeof isWeightUnit === 'function' ? isWeightUnit(item.unidad) : false;
        const changeAmount = isWeight ? (changeSign > 0 ? 0.5 : -0.5) : (changeSign > 0 ? 1 : -1);
        
        let newQty = item.quantity + changeAmount;
        newQty = parseFloat(newQty.toFixed(2));
        
        if (newQty <= 0) {
            cart.splice(itemIndex, 1);
        } else if (newQty > parseFloat(item.stock)) {
            alert("Limite de stock alcanzado.");
        } else {
            cart[itemIndex].quantity = newQty;
        }
        saveAndRenderCart();
    }
}

// Remove from cart
function removeFromCart(id, type) {
    cart = cart.filter(item => !(item.id == id && item.tipo === type));
    saveAndRenderCart();
}

// Save and Render Cart
function saveAndRenderCart() {
    localStorage.setItem('fruver_cart', JSON.stringify(cart));
    
    const countEl = document.getElementById('cart-count');
    const itemsEl = document.getElementById('cart-items');
    
    let totalItems = 0;
    let subtotal = 0;
    let totalDescuentos = 0;
    const envio = 1000;

    itemsEl.innerHTML = '';

    cart.forEach(item => {
        totalItems += item.quantity;
        
        const precio = parseFloat(item.precio);
        const descuentoStr = parseFloat(item.descuento); // Percentage
        
        const lineVal = precio * item.quantity;
        subtotal += lineVal;
        
        if (descuentoStr > 0) {
            totalDescuentos += Math.round(lineVal * (descuentoStr / 100));
        }

        const realPrice = Math.round(precio - (precio * (descuentoStr / 100)));

        itemsEl.innerHTML += `
            <div class="cart-item">
                <img src="${item.imagen || './assets/imgs/fresas.jpg'}" alt="${item.nombre}">
                <div class="cart-item-info">
                    <div class="cart-item-title">${item.nombre}</div>
                    <div class="cart-item-price">$${realPrice.toLocaleString('es-CO')} / ${item.unidad || 'unidad'}</div>
                    <div class="cart-item-controls">
                        <button class="qty-btn" onclick="updateQuantity(${item.id}, '${item.tipo}', -1)">-</button>
                        <span>${item.quantity}</span>
                        <button class="qty-btn" onclick="updateQuantity(${item.id}, '${item.tipo}', 1)">+</button>
                    </div>
                </div>
                <button class="remove-item" onclick="removeFromCart(${item.id}, '${item.tipo}')">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `;
    });

    if (countEl) countEl.innerText = totalItems;
    
    document.getElementById('cart-subtotal').innerText = "$" + subtotal.toLocaleString('es-CO');
    document.getElementById('cart-discounts').innerText = "-$" + totalDescuentos.toLocaleString('es-CO');
    
    let finalTotal = 0;
    if (totalItems > 0) {
        finalTotal = subtotal - totalDescuentos + envio;
    }
    
    document.getElementById('cart-total').innerText = "$" + finalTotal.toLocaleString('es-CO');

    if (cart.length === 0) {
        itemsEl.innerHTML = '<p style="text-align:center; margin-top: 2rem; color: #666;">Tu carrito está vacío.</p>';
    }
}

function loadCartFromStorage() {
    const saved = localStorage.getItem('fruver_cart');
    if (saved) {
        cart = JSON.parse(saved);
        saveAndRenderCart();
    }
}

function goToCheckout() {
    if (cart.length === 0) {
        alert("Tu carrito está vacío.");
        return;
    }
    window.location.href = 'checkout.html';
}
