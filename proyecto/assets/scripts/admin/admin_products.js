// assets/scripts/admin/admin_products.js

// ====================== PRODUCTS ======================
function renderProducts() {
    const tbody = document.getElementById('products-list');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    const datalist = document.getElementById('product-datalist');
    if (datalist) {
        datalist.innerHTML = window.products.map(p => `<option value="${p.nombre}">`).join('');
    }

    window.products.forEach(p => {
        const stockNum = parseInt(p.stock);
        const stockClass = stockNum <= 5 ? 'badge-danger' : stockNum <= 15 ? 'badge-warning' : 'badge-success';
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${p.id}</td>
            <td><strong>${p.nombre}</strong><br><small style="color:#888">${p.unidad || 'unidad'}</small></td>
            <td><span class="badge ${p.tipo === 'fruta' ? 'badge-success' : 'badge-warning'}">${p.tipo}</span></td>
            <td><strong>${formatCOP(p.precio)}</strong></td>
            <td>${formatCOP(p.costo || 0)}</td>
            <td><span class="badge ${stockClass}">${p.stock}</span></td>
            <td>${p.proveedor || '-'}</td>
            <td>
                <button onclick="openProductModal(${p.id})" style="background:var(--info);color:#fff;border:none;padding:5px 10px;border-radius:6px;cursor:pointer;margin-right:4px;"><i class="fa-solid fa-pen"></i></button>
                <button onclick="deleteProduct(${p.id})" style="background:var(--danger);color:#fff;border:none;padding:5px 10px;border-radius:6px;cursor:pointer;"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function openProductModal(id) {
    const modal = document.getElementById('product-modal');
    if (!modal) return;
    const provSelect = document.getElementById('prod-provider');
    provSelect.innerHTML = '<option value="" disabled selected>Seleccione un proveedor</option>' + window.providers.map(pr => `<option value="${pr.nombre}">${pr.nombre}</option>`).join('');

    if (id) {
        const p = window.products.find(prod => prod.id === id);
        if (!p) return;
        document.getElementById('prod-id').value = p.id;
        document.getElementById('prod-name').value = p.nombre;
        document.getElementById('prod-type').value = p.tipo;
        document.getElementById('prod-unit').value = p.unidad || '';
        document.getElementById('prod-price').value = p.precio;
        document.getElementById('prod-cost').value = p.costo || 0;
        document.getElementById('prod-stock').value = p.stock;
        document.getElementById('prod-discount').value = p.descuento || 0;
        document.getElementById('prod-provider').value = p.proveedor || '';
        document.getElementById('prod-modal-title').innerText = 'Editar Producto';
    } else {
        document.getElementById('product-form').reset();
        document.getElementById('prod-id').value = '';
        document.getElementById('prod-modal-title').innerText = 'Agregar Producto';
    }
    modal.style.display = 'block';
}

async function handleProductSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('prod-id').value;
    const newProd = {
        id: id ? parseInt(id) : Date.now(),
        nombre: document.getElementById('prod-name').value,
        tipo: document.getElementById('prod-type').value,
        unidad: document.getElementById('prod-unit').value,
        precio: document.getElementById('prod-price').value,
        costo: document.getElementById('prod-cost').value,
        stock: document.getElementById('prod-stock').value,
        descuento: document.getElementById('prod-discount').value,
        proveedor: document.getElementById('prod-provider').value
    };

    if (id) {
        const index = window.products.findIndex(p => p.id === parseInt(id));
        if (index !== -1) {
             // Preserve existing image
             window.products[index] = { ...window.products[index], ...newProd };
        }
    } else {
        newProd.imagen = './assets/imgs/fresas.jpg'; // default placeholder
        window.products.push(newProd);
    }

    await mockUpdateProducts(window.products);
    closeModal('product-modal');
    renderProducts();
    if(typeof renderDashboard === 'function') renderDashboard();
    showNotification(id ? '✅ Producto actualizado' : '✅ Producto agregado');
}

async function deleteProduct(id) {
    if (!confirm('¿Eliminar este producto permanentemente?')) return;
    await mockDeleteProduct(id);  // Marca is_active=false en Supabase
    window.products = window.products.filter(p => p.id !== id);
    renderProducts();
    if(typeof renderDashboard === 'function') renderDashboard();
    showNotification('🗑️ Producto eliminado', 'danger');
}
