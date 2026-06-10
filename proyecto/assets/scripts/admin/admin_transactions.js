// assets/scripts/admin/admin_transactions.js

// ====================== HISTORIAL VENTAS ======================
async function renderSalesHistory() {
    const tbody = document.getElementById('sales-history-list');
    if (!tbody) return;
    tbody.innerHTML = '';

    const filterDate = (document.getElementById('history-date') || {}).value;
    const list = filterDate ? window.salesHistory.filter(s => s.fecha && s.fecha.startsWith(filterDate)) : window.salesHistory;

    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#aaa;padding:2rem;">Sin ventas para mostrar.</td></tr>';
        return;
    }

    list.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>#${s.id}</strong></td>
            <td>${new Date(s.fecha).toLocaleString('es-CO')}</td>
            <td>${s.items} productos</td>
            <td><strong>${formatCOP(s.total)}</strong></td>
            <td><span class="badge badge-success">${s.metodoPago || '-'}</span></td>
            <td>
                <button onclick="printInvoice('${s.id}')" style="background:var(--danger);color:#fff;border:none;padding:5px 10px;border-radius:6px;cursor:pointer;" title="Imprimir facturita">
                    <i class="fa-solid fa-file-pdf"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function filterSalesByDate() {
    renderSalesHistory();
}

function exportSalesCSV() {
    if (window.salesHistory.length === 0) {
        showNotification('No hay ventas para exportar', 'warning');
        return;
    }
    const filterDate = (document.getElementById('history-date') || {}).value;
    const list = filterDate ? window.salesHistory.filter(s => s.fecha && s.fecha.startsWith(filterDate)) : window.salesHistory;
    
    let csvContent = "data:text/csv;charset=utf-8,ID,Fecha,Total,Metodo de Pago,Items\n";
    list.forEach(s => {
        const row = [s.id, new Date(s.fecha).toLocaleString('es-CO'), s.total, s.metodoPago || '', s.items].join(",");
        csvContent += row + "\n";
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Reporte_Ventas_${filterDate || 'Historico'}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
}

function printAllSales() {
    if (window.salesHistory.length === 0) {
        showNotification('No hay ventas para imprimir', 'warning');
        return;
    }
    const filterDate = (document.getElementById('history-date') || {}).value;
    const list = filterDate ? window.salesHistory.filter(s => s.fecha && s.fecha.startsWith(filterDate)) : window.salesHistory;
    const cfg = JSON.parse(localStorage.getItem('fruver_settings')) || {};
    const biz = cfg.nombreNegocio || 'FRUVER';
    
    let rowsHtml = '';
    let grandTotal = 0;
    list.forEach(s => {
        grandTotal += Number(s.total) || 0;
        rowsHtml += `<tr>
            <td style="padding:10px; border-bottom:1px solid #eee;">#${s.id}</td>
            <td style="padding:10px; border-bottom:1px solid #eee;">${new Date(s.fecha).toLocaleString('es-CO')}</td>
            <td style="padding:10px; border-bottom:1px solid #eee;">${s.metodoPago || '-'}</td>
            <td style="padding:10px; border-bottom:1px solid #eee; text-align:right;">${formatCOP(s.total)}</td>
        </tr>`;
    });

    const win = window.open('', '_blank', 'width=800,height=600');
    win.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Reporte de Ventas</title>
    <style>
        body { font-family: sans-serif; padding: 40px; color: #333; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #f5f5f5; padding: 12px; text-transform: uppercase; font-size: 13px; text-align: left; }
        .total { text-align: right; font-size: 18px; font-weight: bold; margin-top: 20px; }
    </style></head><body>
    <h2>Reporte de Ventas - ${biz}</h2>
    <p>Fecha de filtro: ${filterDate || 'Todo el histórico'}</p>
    <table>
        <thead><tr><th>Referencia</th><th>Fecha</th><th>Método de Pago</th><th style="text-align:right">Total</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
    </table>
    <div class="total">TOTAL GENERAL: ${formatCOP(grandTotal)}</div>
    <script>window.onload=function(){window.print();}<\/script>
    </body></html>`);
    win.document.close();
}

// ====================== FACTURA ======================
function printInvoice(id) {
    const sale = window.salesHistory.find(s => s.id === id);
    if (!sale) { alert('Venta no encontrada.'); return; }
    const cfg = window.settings || {};
    const biz = cfg.nombreNegocio || 'FRUVER';
    const addr = cfg.direccion || '';

    const itemsHtml = (sale.detalles && Array.isArray(sale.detalles))
        ? sale.detalles.map(d => `
            <tr>
                <td style="padding:10px; border-bottom:1px solid #eee;">${d.nombre}</td>
                <td style="padding:10px; border-bottom:1px solid #eee; text-align:center;">${d.cant}</td>
                <td style="padding:10px; border-bottom:1px solid #eee; text-align:right;">${formatCOP(d.sub)}</td>
            </tr>`).join('')
        : `<tr><td colspan="3" style="text-align:center; padding:10px;">Venta de catálogo</td></tr>`;

    const win = window.open('', '_blank', 'width=600,height=800');
    win.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Factura ${sale.id}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Inter', sans-serif; padding: 40px; color: #333; margin: auto; max-width: 500px; line-height: 1.5; }
        .invoice-card { border: 1px solid #e0e0e0; border-radius: 12px; padding: 30px; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
        .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #2e7d32; padding-bottom: 15px; margin-bottom: 20px; }
        h1 { margin: 0; color: #2e7d32; font-size: 24px; font-weight: 700; display:flex; align-items:center; gap:8px;}
        h1 span { font-size: 16px; color: #fff; background: #2e7d32; padding: 4px 10px; border-radius: 16px; font-weight: 600; }
        .biz-details { font-size: 13px; color: #666; text-align: right; }
        .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; background: #f9f9f9; padding: 15px; border-radius: 8px; margin-bottom: 25px; font-size: 14px;}
        table { width: 100%; border-collapse: collapse; margin-bottom: 25px; font-size: 14px;}
        th { background: #f5f5f5; padding: 12px 10px; text-transform: uppercase; font-size: 12px; color: #555; text-align: left; }
        th:last-child { text-align: right; }
        .total-box { display: flex; justify-content: flex-end; align-items: center; border-bottom: 2px dashed #ccc; padding-bottom: 15px; margin-bottom: 20px;}
        .total-box div { background: #2e7d32; color: white; padding: 10px 20px; border-radius: 8px; font-size: 18px; font-weight: 700; }
        .footer { text-align: center; color: #888; font-size: 13px; }
        .footer strong { color: #2e7d32; display:block; margin-top: 5px; }
    </style></head><body>
    <div class="invoice-card">
        <div class="header">
            <h1>🌿 FRUVER <span>Factura Electrónica</span></h1>
            <div class="biz-details">
                <strong>${biz}</strong><br>
                ${addr}
            </div>
        </div>
        <div class="meta">
            <div>
                <strong style="color:#555">Nro Factura:</strong> <br>#${sale.id}
            </div>
            <div>
                <strong style="color:#555">Fecha:</strong> <br>${new Date(sale.fecha).toLocaleString('es-CO')}
            </div>
            <div>
                <strong style="color:#555">Método de Pago:</strong> <br>${sale.metodoPago || '-'}
            </div>
        </div>
        <table>
            <thead><tr><th>Producto</th><th style="text-align:center">Cant</th><th style="text-align:right;">Subtotal</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
        </table>
        <div class="total-box" style="flex-direction: column; align-items: flex-end;">
            ${(parseFloat(cfg.iva) || 0) > 0 ? `
            <div style="font-size:14px; color:#555; background:transparent; padding:0 0 5px 0;">Base: ${formatCOP(Math.round(sale.total / (1 + (parseFloat(cfg.iva)/100))))}</div>
            <div style="font-size:14px; color:#555; background:transparent; padding:0 0 10px 0;">IVA (${parseFloat(cfg.iva)}%): ${formatCOP(sale.total - Math.round(sale.total / (1 + (parseFloat(cfg.iva)/100))))}</div>
            ` : ''}
            <div style="background: #2e7d32; color: white; padding: 10px 20px; border-radius: 8px; font-size: 18px; font-weight: 700;">
                TOTAL: ${formatCOP(sale.total)}
            </div>
        </div>
        <div class="footer">
            ¡Gracias por preferir nuestros productos frescos!
            <strong>${biz}</strong>
        </div>
    </div>
    <script>window.onload=function(){window.print();}<\/script>
    </body></html>`);
    win.document.close();
}

// ====================== COMPRAS ======================
function renderPurchases() {
    const tbody = document.getElementById('purchases-list');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (window.purchasesHistory.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#aaa;padding:2rem;">Sin compras registradas.</td></tr>';
        return;
    }
    window.purchasesHistory.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>#${p.id}</strong></td>
            <td>${new Date(p.fecha).toLocaleString('es-CO')}</td>
            <td>${p.proveedor}</td>
            <td>${p.producto}</td>
            <td>${p.cantidad}</td>
            <td><strong>${formatCOP(p.costo)}</strong></td>
        `;
        tbody.appendChild(tr);
    });
}

function openPurchaseModal() {
    document.getElementById('purchase-form').reset();
    const provSelect = document.getElementById('purch-provider');
    provSelect.innerHTML = '<option value="">Seleccione un proveedor...</option>' + window.providers.map(pr => `<option value="${pr.nombre}">${pr.nombre}</option>`).join('');
    document.getElementById('purchase-modal').style.display = 'block';
}

async function submitPurchaseModal(e) {
    e.preventDefault();
    const proveedor = document.getElementById('purch-provider').value;
    const prodName = document.getElementById('purch-prod-name').value;
    const p = window.products.find(prod => prod.nombre.toLowerCase() === prodName.toLowerCase());
    if (!p) { showNotification('Producto no encontrado. Selecciona uno válido.', 'danger'); return; }
    
    const cantidad = parseInt(document.getElementById('purch-qty').value);
    const costo = parseInt(document.getElementById('purch-cost').value);
    
    const purchaseId = 'C' + Date.now().toString().slice(-6);
    const purchase = { id: purchaseId, fecha: new Date().toISOString(), proveedor, producto: p.nombre, cantidad, costo };
    
    p.stock = parseInt(p.stock) + cantidad;
    await mockUpdateProducts(window.products);
    
    await mockAddInvLog({ producto: p.nombre, tipo: 'entrada', cantidad, motivo: `Compra a ${proveedor}`, fecha: purchase.fecha });
    await mockAddPurchase(purchase);
    window.purchasesHistory.unshift(purchase);
    
    renderPurchases();
    if(typeof renderInventory === 'function') renderInventory();
    showNotification(`✅ Compra #${purchaseId} registrada exitosamente`);
    closeModal('purchase-modal');
}
