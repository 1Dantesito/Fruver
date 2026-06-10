// assets/scripts/admin/admin_inventory.js

// ====================== INVENTARIO ======================
async function renderInventory() {
    const logsRes = await mockGetInventoryLogs();
    const logs = logsRes.data || [];
    const tbody = document.getElementById('inventory-logs');
    if (!tbody) return;
    tbody.innerHTML = '';

    const totalStock = window.products.reduce((acc, p) => acc + parseInt(p.stock || 0), 0);
    const el = document.getElementById('total-stock-count');
    if (el) el.innerText = totalStock + ' und';

    if (logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#aaa;padding:2rem;">Sin movimientos registrados.</td></tr>';
        return;
    }

    logs.forEach(l => {
        const tr = document.createElement('tr');
        const typeClass = l.tipo === 'entrada' ? 'badge-success' : (l.tipo === 'perdida' ? 'badge-danger' : 'badge-warning');
        tr.innerHTML = `
            <td>${new Date(l.fecha).toLocaleString('es-CO')}</td>
            <td>${l.producto}</td>
            <td><span class="badge ${typeClass}">${l.tipo}</span></td>
            <td>${l.cantidad}</td>
            <td>${l.notas || l.motivo || '-'}</td>
        `;
        tbody.appendChild(tr);
    });
}

function openEntryModal() {
    document.getElementById('entry-form').reset();
    document.getElementById('entry-modal').style.display = 'block';
}

function submitEntryModal(e) {
    e.preventDefault();
    const prodName = document.getElementById('entry-prod-name').value;
    const p = window.products.find(prod => prod.nombre.toLowerCase() === prodName.toLowerCase());
    if (!p) { showNotification('Producto no encontrado. Selecciona uno válido.', 'danger'); return; }
    const cant = parseInt(document.getElementById('entry-qty').value);
    const motivo = document.getElementById('entry-motive').value;

    p.stock = parseInt(p.stock) + cant;
    mockUpdateProducts(window.products);
    mockAddInvLog({ producto_id: p.id, tipo: 'in', cantidad: cant, notas: motivo })
        .then(() => { 
            renderInventory(); 
            showNotification('✅ Entrada registrada'); 
            closeModal('entry-modal');
        });
}

function registerLoss() {
    document.getElementById('loss-form').reset();
    document.getElementById('loss-modal').style.display = 'block';
}

function submitLossModal(e) {
    e.preventDefault();
    const prodName = document.getElementById('loss-prod-name').value;
    const p = window.products.find(prod => prod.nombre.toLowerCase() === prodName.toLowerCase());
    if (!p) { showNotification('Producto no encontrado.', 'danger'); return; }
    const cant = parseInt(document.getElementById('loss-qty').value);
    const motivo = document.getElementById('loss-motive').value;

    p.stock = Math.max(0, parseInt(p.stock) - cant);
    mockUpdateProducts(window.products);
    mockAddInvLog({ producto_id: p.id, tipo: 'waste', cantidad: cant, notas: motivo })
        .then(() => { 
            renderInventory(); 
            showNotification('🗑️ Pérdida registrada', 'danger'); 
            closeModal('loss-modal');
        });
}
