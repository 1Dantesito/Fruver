// assets/scripts/admin/admin_utils.js

function formatCOP(value) {
    const symbol = window.settings?.moneda || '$';
    return `${symbol} ${parseInt(value || 0).toLocaleString('es-CO')}`;
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
}

function showNotification(msg, type = 'success') {
    const box = document.getElementById('notification-box');
    if (!box) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    const colors = { success: '#2e7d32', danger: '#d32f2f', warning: '#ffa000' };
    toast.style.borderLeftColor = colors[type] || colors.success;
    toast.innerHTML = `<span>${msg}</span>`;
    box.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function filterTable(tableId, value) {
    const rows = document.querySelectorAll('#' + tableId + ' tbody tr');
    rows.forEach(row => {
        row.style.display = row.innerText.toLowerCase().includes(value.toLowerCase()) ? '' : 'none';
    });
}

function logout() {
    if (confirm('¿Cerrar sesión?')) {
        localStorage.removeItem('fruver_session');
        window.location.href = 'login.html';
    }
}

async function saveConfig() {
    const s = {
        nombreNegocio: document.getElementById('conf-name').value,
        direccion: document.getElementById('conf-addr').value,
        iva: document.getElementById('conf-tax').value,
        moneda: document.getElementById('conf-currency').value
    };
    await mockUpdateSettings(s);
    window.settings = s;
    showNotification('✅ Configuración guardada');
}
