// ============================================================
// assets/scripts/admin/admin_dashboard.js
// FRUVER ERP — Núcleo del Panel Administrativo
// Gestiona la navegación entre secciones (SPA), la carga inicial de datos
// y la actualización de los indicadores (KPIs) en tiempo real.
// ============================================================

// ====================== NAVIGATION ======================
function switchSection(sectionId, element) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');

    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    element.classList.add('active');

    const titles = {
        dashboard: 'Dashboard General',
        productos: 'Gestión de Productos',
        ventas: 'Registrar Venta (POS)',
        historial: 'Historial de Ventas',
        compras: 'Compras a Proveedores',
        inventario: 'Control de Inventario',
        proveedores: 'Gestión de Proveedores',
        usuarios: 'Gestión de Personal',
        reportes: 'Reportes y Análisis',
        configuracion: 'Configuración del Negocio',
        peticiones: 'Peticiones de Contacto'
    };
    document.getElementById('section-title').innerText = titles[sectionId] || sectionId;

    if (sectionId === 'dashboard') renderDashboard();
    if (sectionId === 'productos' && typeof renderProducts === 'function') renderProducts();
    if (sectionId === 'ventas' && typeof renderPOS === 'function') renderPOS();
    if (sectionId === 'historial' && typeof renderSalesHistory === 'function') renderSalesHistory();
    if (sectionId === 'compras' && typeof renderPurchases === 'function') renderPurchases();
    if (sectionId === 'inventario' && typeof renderInventory === 'function') renderInventory();
    if (sectionId === 'proveedores' && typeof renderProviders === 'function') renderProviders();
    if (sectionId === 'usuarios' && typeof renderUsers === 'function') renderUsers();
    if (sectionId === 'reportes' && typeof renderReports === 'function') renderReports();
}

function goToSection(sectionId) {
    const navItem = document.querySelector(`.nav-item[onclick*="'${sectionId}'"]`);
    if (navItem) {
        switchSection(sectionId, navItem);
    } else {
        switchSection(sectionId, document.querySelector('.nav-item'));
    }
}

// ====================== DASHBOARD ======================
function renderDashboard() {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = window.salesHistory.filter(s => s.fecha && s.fecha.startsWith(today));
    const totalToday = todaySales.reduce((acc, s) => acc + (Number(s.total) || 0), 0);

    document.getElementById('stat-daily-sales').innerText = formatCOP(totalToday);
    document.getElementById('stat-sales-count').innerText = todaySales.length;

    const lowStock = window.products.filter(p => parseInt(p.stock) <= 10).length;
    document.getElementById('stat-low-stock').innerText = lowStock;

    const monthlyTotal = window.salesHistory.reduce((acc, s) => acc + (Number(s.total) || 0), 0);
    document.getElementById('stat-monthly-sales').innerText = formatCOP(monthlyTotal);

    if (lowStock > 0) {
        showNotification(`⚠️ ${lowStock} producto(s) con stock bajo`, 'warning');
    }

    updateCharts();
}

function initCharts() {
    const ctxSales = document.getElementById('salesChart');
    const ctxCat = document.getElementById('catChart');
    if (!ctxSales || !ctxCat) return;

    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const weeklyData = Array(7).fill(0);
    const now = new Date();
    window.salesHistory.forEach(s => {
        if (!s.fecha) return;
        const d = new Date(s.fecha);
        const diffDays = Math.floor((now - d) / 86400000);
        if (diffDays < 7 && diffDays >= 0) {
            weeklyData[d.getDay()] += Number(s.total) || 0;
        }
    });

    try {
        window.salesChart = new Chart(ctxSales.getContext('2d'), {
            type: 'line',
            data: {
                labels: days,
                datasets: [{
                    label: 'Ventas ($)',
                    data: weeklyData,
                    borderColor: '#2e7d32',
                    tension: 0.4,
                    fill: true,
                    backgroundColor: 'rgba(46, 125, 50, 0.1)',
                    pointBackgroundColor: '#2e7d32'
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } }
            }
        });

        const frutas = window.products.filter(p => p.tipo === 'fruta').length;
        const verduras = window.products.filter(p => p.tipo === 'verdura').length;
        window.catChart = new Chart(ctxCat.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['Frutas', 'Verduras'],
                datasets: [{
                    data: [frutas || 1, verduras || 1],
                    backgroundColor: ['#2e7d32', '#ffa000'],
                    borderWidth: 0
                }]
            },
            options: { responsive: true }
        });
    } catch (e) {
        console.error("Error init charts", e);
    }
}

function updateCharts() {
    if (!window.salesChart) return;
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const weeklyData = Array(7).fill(0);
    const now = new Date();
    window.salesHistory.forEach(s => {
        if (!s.fecha) return;
        const d = new Date(s.fecha);
        const diffDays = Math.floor((now - d) / 86400000);
        if (diffDays < 7 && diffDays >= 0) weeklyData[d.getDay()] += Number(s.total) || 0;
    });
    window.salesChart.data.datasets[0].data = weeklyData;
    window.salesChart.update();
}

// ====================== REPORTES (from dashboard/charts) ======================
function renderReports() {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = window.salesHistory.filter(s => s.fecha && s.fecha.startsWith(today));

    let totalProfit = 0;
    todaySales.forEach(s => {
        if (s.detalles && Array.isArray(s.detalles)) {
            s.detalles.forEach(d => {
                const p = window.products.find(prod => prod.nombre === d.nombre);
                if (p) totalProfit += (parseInt(p.precio) - parseInt(p.costo || 0)) * d.cant;
            });
        } else {
            totalProfit += (Number(s.total) || 0) * 0.3;
        }
    });

    const profitEl = document.getElementById('report-today-profit');
    if (profitEl) profitEl.innerText = formatCOP(Math.round(totalProfit));

    mockGetInventoryLogs().then(res => {
        const losses = (res.data || []).filter(l => l.tipo === 'perdida').reduce((acc, l) => acc + l.cantidad, 0);
        const lossEl = document.getElementById('report-losses');
        if (lossEl) lossEl.innerText = losses + ' und';
    });

    initProfitChart();
}

function initProfitChart() {
    const ctx = document.getElementById('profitChart');
    if (!ctx) return;
    if (window.profitChart) window.profitChart.destroy();
    if (window.topProdChart) window.topProdChart.destroy();
    if (window.payMethodChart) window.payMethodChart.destroy();

    const monthly = [0, 0, 0, 0, 0, 0];
    const now = new Date();
    window.salesHistory.forEach(s => {
        if (!s.fecha) return;
        const d = new Date(s.fecha);
        const diffMonths = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
        if (diffMonths < 6 && diffMonths >= 0) monthly[5 - diffMonths] += Number(s.total) || 0;
    });
    const labels = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        labels.push(d.toLocaleString('es-CO', { month: 'short', year: '2-digit' }));
    }
    window.profitChart = new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels,
            datasets: [{ label: 'Ventas ($)', data: monthly, backgroundColor: '#4caf50', borderRadius: 8 }]
        },
        options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });

    const prodCounts = {};
    window.salesHistory.forEach(s => {
        if (s.detalles) {
            s.detalles.forEach(d => {
                prodCounts[d.nombre] = (prodCounts[d.nombre] || 0) + d.cant;
            });
        }
    });
    const topProd = Object.entries(prodCounts).sort((a,b) => b[1] - a[1]).slice(0, 5);
    const ctxTop = document.getElementById('topProductsChart');
    if (ctxTop && topProd.length > 0) {
        window.topProdChart = new Chart(ctxTop.getContext('2d'), {
            type: 'bar',
            data: {
                labels: topProd.map(x => x[0].length > 15 ? x[0].substring(0, 15) + '...' : x[0]),
                datasets: [{ label: 'Unidades', data: topProd.map(x => x[1]), backgroundColor: '#ffa000', borderRadius: 6 }]
            },
            options: { indexAxis: 'y', responsive: true, plugins: { legend: { display: false } } }
        });
    }

    const methCounts = {};
    window.salesHistory.forEach(s => {
        const m = s.metodoPago || 'Efectivo';
        methCounts[m] = (methCounts[m] || 0) + Number(s.total || 0);
    });
    const ctxMeth = document.getElementById('paymentMethodChart');
    if (ctxMeth && Object.keys(methCounts).length > 0) {
        window.payMethodChart = new Chart(ctxMeth.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: Object.keys(methCounts),
                datasets: [{ data: Object.values(methCounts), borderWidth: 0, backgroundColor: ['#1976d2', '#2e7d32', '#fbc02d', '#8e24aa'] }]
            },
            options: { responsive: true, plugins: { legend: { position: 'right' } } }
        });
    }
}
