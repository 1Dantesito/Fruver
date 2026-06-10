// assets/scripts/admin/admin_pos.js

// ====================== POS (VENTAS) ======================
function renderPOS() {
    const grid = document.getElementById('pos-grid');
    if (!grid) return;
    const searchTerm = (document.getElementById('pos-search') || {}).value?.toLowerCase() || '';
    grid.innerHTML = '';

    const filtered = window.products.filter(p => p.nombre.toLowerCase().includes(searchTerm) && parseInt(p.stock) > 0);

    if (filtered.length === 0) {
        grid.innerHTML = '<p style="color:#888;padding:20px;">No se encontraron productos con stock disponible.</p>';
        return;
    }

    filtered.forEach(p => {
        const card = document.createElement('div');
        card.className = 'pos-card';
        card.onclick = () => addToCart(p);
        card.innerHTML = `
            <img src="${p.imagen}" onerror="this.src='https://placehold.co/200x120/e8f5e9/2e7d32?text=${encodeURIComponent(p.nombre)}'" alt="${p.nombre}">
            <div class="pos-card-body">
                <h4>${p.nombre}</h4>
                <p>${formatCOP(p.precio)}</p>
                <small style="color:#999">Stock: ${p.stock} ${p.unidad || ''}</small>
            </div>
        `;
        grid.appendChild(card);
    });
}

function addToCart(p) {
    const existing = window.cart.find(item => item.id === p.id);
    if (existing) {
        if (existing.quantity >= parseInt(p.stock)) {
            showNotification('⚠️ Excede stock disponible', 'warning');
            return;
        }
        existing.quantity++;
    } else {
        window.cart.push({ ...p, quantity: 1 });
    }
    renderCart();
}

function renderCart() {
    const list = document.getElementById('cart-list');
    if (!list) return;
    list.innerHTML = '';
    let total = 0;

    if (window.cart.length === 0) {
        list.innerHTML = '<p style="text-align:center;color:#ccc;padding:2rem;">Carrito vacío. Selecciona un producto.</p>';
    } else {
        window.cart.forEach((item, index) => {
            const precio = parseFloat(item.precio) || 0;
            const desc = parseFloat(item.descuento) || 0;
            const finalPrice = desc > 0 ? Math.round(precio - (precio * (desc / 100))) : precio;
            
            const subtotal = finalPrice * item.quantity;
            total += subtotal;
            const div = document.createElement('div');
            div.className = 'cart-item';
            div.innerHTML = `
                <div>
                    <strong>${item.nombre}</strong><br>
                    <small style="color:#888">${item.quantity} × ${formatCOP(finalPrice)}${desc > 0 ? ' <span style="color:var(--danger);font-size:0.7rem">Dto.</span>' : ''}</small>
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                    <strong>${formatCOP(subtotal)}</strong>
                    <button onclick="changeQty(${index},-1)" style="border:none;background:#eee;border-radius:4px;width:24px;height:24px;cursor:pointer;">-</button>
                    <button onclick="changeQty(${index},1)" style="border:none;background:#eee;border-radius:4px;width:24px;height:24px;cursor:pointer;">+</button>
                    <button onclick="removeFromCart(${index})" style="border:none;color:var(--danger);background:none;cursor:pointer;font-size:1rem;"><i class="fa-solid fa-times"></i></button>
                </div>
            `;
            list.appendChild(div);
        });
    }
    document.getElementById('cart-total-amount').innerText = formatCOP(total);
}

function changeQty(index, delta) {
    const item = window.cart[index];
    const prod = window.products.find(p => p.id === item.id);
    const newQty = item.quantity + delta;
    if (newQty < 1) return removeFromCart(index);
    if (prod && newQty > parseInt(prod.stock)) {
        showNotification('⚠️ Excede stock disponible', 'warning');
        return;
    }
    window.cart[index].quantity = newQty;
    renderCart();
}

function removeFromCart(index) {
    window.cart.splice(index, 1);
    renderCart();
}

// ============================================================
// assets/scripts/admin/admin_pos.js
// FRUVER ERP — Punto de Venta (POS)
// Esta sección gestiona el carrito de compras en el panel administrativo,
// permitiendo agregar productos, cambiar cantidades y facturar.
// ============================================================

// Flag global para evitar duplicidad de ventas en procesos lentos
let _checkoutInProgress = false;

/**
 * Función principal de Facturación (Checkout).
 * Realiza la persistencia de la venta en Supabase y actualiza inventarios.
 */
async function checkoutSale() {
    if (window.cart.length === 0) {
        showNotification('⚠️ El carrito está vacío', 'warning');
        return;
    }

    // Evitar doble clic / doble envío
    if (_checkoutInProgress) {
        showNotification('⏳ Procesando venta, espera un momento...', 'warning');
        return;
    }
    _checkoutInProgress = true;

    // Deshabilitar botón visualmente
    const btnCheckout = document.getElementById('btn-checkout');
    if (btnCheckout) {
        btnCheckout.disabled = true;
        btnCheckout.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Procesando...';
    }

    try {
        const total = window.cart.reduce((a, b) => {
            const precio = parseFloat(b.precio) || 0;
            const desc = parseFloat(b.descuento) || 0;
            const finalPrice = desc > 0 ? Math.round(precio - (precio * (desc / 100))) : precio;
            return a + (finalPrice * b.quantity);
        }, 0);
        
        const method = document.getElementById('payment-method').value;
        const saleId = 'V' + Date.now().toString().slice(-6);
        const sale = {
            id: saleId,
            fecha: new Date().toISOString(),
            total,
            items: window.cart.length,
            metodoPago: method,
            detalles: window.cart.map(i => {
                const precio = parseFloat(i.precio) || 0;
                const desc = parseFloat(i.descuento) || 0;
                const finalPrice = desc > 0 ? Math.round(precio - (precio * (desc / 100))) : precio;
                return { nombre: i.nombre, product_id: i.id, cant: i.quantity, sub: finalPrice * i.quantity };
            })
        };

        // Reduce stock individualmente & Log movement
        for (const item of window.cart) {
            const p = window.products.find(prod => prod.id === item.id);
            if (p) {
                const newStock = Math.max(0, parseInt(p.stock) - item.quantity);
                p.stock = newStock;
                // Actualizar stock en Supabase de forma individual (más confiable)
                await mockUpdateStock(p.id, newStock);
                await mockAddInvLog({
                    producto_id: p.id,
                    tipo: 'out',
                    cantidad: item.quantity,
                    notas: `Venta POS #${saleId}`
                });
            }
        }

        await mockAddSale(sale);
        window.salesHistory.unshift(sale);

        window.cart = [];
        renderCart();
        renderPOS();
        if(typeof renderInventory === 'function') renderInventory();
        if(typeof renderDashboard === 'function') renderDashboard();
        showNotification(`✅ Venta #${saleId} registrada por ${formatCOP(total)}`);

    } catch (err) {
        console.error('Error en checkout:', err);
        showNotification('❌ Error al registrar la venta. Intenta de nuevo.', 'danger');
    } finally {
        // Siempre restaurar el botón, haya éxito o error
        _checkoutInProgress = false;
        if (btnCheckout) {
            btnCheckout.disabled = false;
            btnCheckout.innerHTML = '<i class="fa-solid fa-check-circle"></i> REALIZAR VENTA';
        }
    }
}

