// ============================================================
// assets/scripts/admin/admin_state.js
// FRUVER ERP — Estado Global del Panel Administrativo
// Roles soportados: super_admin | admin | empleado
// ============================================================

// ==========================================
// ESTADO GLOBAL — Variables compartidas
// ==========================================
window.products        = [];
window.providers       = [];
window.salesHistory    = [];
window.cart            = [];
window.purchasesHistory= [];
window.salesChart      = null;
window.catChart        = null;
window.profitChart     = null;
window.topProdChart    = null;
window.payMethodChart  = null;
window.settings        = {};

// ==========================================
// INICIALIZACIÓN AL CARGAR EL DOM
// ==========================================
document.addEventListener('DOMContentLoaded', async () => {

    // Leer la sesión del usuario desde localStorage
    const session = JSON.parse(localStorage.getItem('fruver_session'));

    // Roles con permiso de acceso al panel
    const rolesPermitidos = ['super_admin', 'admin', 'empleado'];

    if (!session || !rolesPermitidos.includes(session.role)) {
        alert('Acceso denegado. Inicia sesión primero.');
        window.location.href = 'login.html';
        return;
    }

    // Mostrar nombre del usuario en el header
    const adminNameEl = document.getElementById('admin-name');
    if (adminNameEl) adminNameEl.innerText = session.nombre;

    // ---- Lógica de permisos por rol ----
    if (session.role === 'super_admin') {
        aplicarPermisosSuperAdmin(session);
    } else if (session.role === 'admin') {
        aplicarPermisosAdmin();
    } else {
        aplicarPermisosEmpleado();
    }

    // Cargar todos los datos del sistema
    await loadAllData();

    // Inicializar gráficas y vistas
    if (typeof initCharts    === 'function') initCharts();
    if (typeof renderDashboard === 'function') renderDashboard();
    if (typeof renderProducts  === 'function') renderProducts();
    if (typeof renderSalesHistory === 'function') renderSalesHistory();
});


// ==========================================
// PERMISOS: SUPER ADMIN
// Acceso ilimitado + insignia visual especial
// ==========================================
function aplicarPermisosSuperAdmin(session) {

    // Asegurar que TODOS los items del nav sean visibles
    document.querySelectorAll('.nav-item').forEach(item => {
        item.style.display = '';
    });

    // Insertar insignia "SUPER ADMIN" en el sidebar header
    const sidebarHeader = document.querySelector('.sidebar-header');
    if (sidebarHeader && !document.getElementById('super-badge')) {
        const badge = document.createElement('div');
        badge.id = 'super-badge';
        badge.innerHTML = `
            <div style="
                margin: 0 1.5rem 0.8rem;
                padding: 5px 12px;
                background: linear-gradient(135deg, #ffa000, #ff6f00);
                border-radius: 20px;
                text-align: center;
                font-size: 0.72rem;
                font-weight: 700;
                letter-spacing: 1.5px;
                color: #fff;
                text-transform: uppercase;
                box-shadow: 0 3px 10px rgba(255,111,0,0.4);
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
            ">
                <i class="fa-solid fa-shield-halved"></i> SUPER ADMIN
            </div>`;
        sidebarHeader.insertAdjacentElement('afterend', badge);
    }

    // Borde dorado en el avatar del header
    const userImg = document.querySelector('.user-profile img');
    if (userImg) {
        userImg.style.border = '3px solid #ffa000';
        userImg.src = `https://ui-avatars.com/api/?name=Super+Admin&background=ffa000&color=fff`;
    }

    // Tooltip en el nombre del usuario
    const adminNameEl = document.getElementById('admin-name');
    if (adminNameEl) {
        adminNameEl.title = 'Super Administrador — Acceso total';
        adminNameEl.style.color = '#ffa000';
        adminNameEl.style.fontWeight = '700';
    }
}


// ==========================================
// PERMISOS: ADMIN ESTÁNDAR
// Acceso completo sin insignia especial
// ==========================================
function aplicarPermisosAdmin() {
    // Admin tiene acceso a todo — no ocultar nada
    document.querySelectorAll('.nav-item').forEach(item => {
        item.style.display = '';
    });
}


// ==========================================
// PERMISOS: EMPLEADO
// Acceso restringido (sin configuración, usuarios, reportes...)
// ==========================================
function aplicarPermisosEmpleado() {
    const sectionsOcultas = [
        'configuracion', 'usuarios', 'reportes',
        'proveedores', 'compras', 'inventario', 'peticiones'
    ];
    sectionsOcultas.forEach(id => {
        const navItem = document.querySelector(`.nav-item[onclick*="'${id}'"]`);
        if (navItem) navItem.style.display = 'none';
    });

    // Ocultar botón de agregar productos
    const btnAdd = document.querySelector('#productos .btn-add');
    if (btnAdd) btnAdd.style.display = 'none';
}


// ==========================================
// CARGA DE DATOS GLOBALES
// ==========================================
async function loadAllData() {
    const [pRes, provRes, sRes, setRes, purchRes] = await Promise.all([
        mockGetProducts(),
        mockGetProviders(),
        mockGetSalesHistory(),
        mockGetSettings(),
        mockGetPurchases()
    ]);

    window.products         = pRes.data   || [];
    window.providers        = provRes.data || [];
    window.salesHistory     = sRes.data   || [];
    window.settings         = setRes.data || {};
    window.purchasesHistory = purchRes.data || [];

    // Rellenar campos de configuración si existen en el DOM
    if (window.settings) {
        const campos = {
            'conf-name':     window.settings.nombreNegocio,
            'conf-addr':     window.settings.direccion,
            'conf-tax':      window.settings.iva,
            'conf-currency': window.settings.moneda
        };
        Object.entries(campos).forEach(([id, val]) => {
            const el = document.getElementById(id);
            if (el && val !== undefined) el.value = val;
        });
    }
}
