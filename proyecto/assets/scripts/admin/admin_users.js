// assets/scripts/admin/admin_users.js

// ====================== USUARIOS ======================
function renderUsers() {
    const users = JSON.parse(localStorage.getItem('fruver_employees')) || [];
    const tbody = document.getElementById('users-list');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#aaa;padding:2rem;">Sin usuarios registrados.</td></tr>';
        return;
    }
    users.forEach((u, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${u.nombre}</strong></td>
            <td>${u.correo}</td>
            <td><span class="badge ${u.role === 'admin' ? 'badge-success' : 'badge-warning'}">${u.role || 'cliente'}</span></td>
            <td>
                <button onclick="toggleUserRole(${index})" style="background:var(--info);color:#fff;border:none;padding:5px 10px;border-radius:6px;cursor:pointer;margin-right:4px;" title="Cambiar Rol"><i class="fa-solid fa-user-shield"></i></button>
                <button onclick="deleteUser(${index})" style="background:var(--danger);color:#fff;border:none;padding:5px 10px;border-radius:6px;cursor:pointer;"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function openUserModal() {
    document.getElementById('user-form').reset();
    document.getElementById('user-modal').style.display = 'block';
}

function submitUserModal(e) {
    e.preventDefault();
    const nombre = document.getElementById('emp-name').value;
    const correo = document.getElementById('emp-email').value;
    const clave = document.getElementById('emp-pass').value;
    const role = document.getElementById('emp-role').value;

    const users = JSON.parse(localStorage.getItem('fruver_employees')) || [];
    if (users.find(u => u.correo === correo)) { showNotification('Ese correo ya existe en empleados.', 'danger'); return; }
    users.push({ id: Date.now(), nombre, correo, clave, role });
    localStorage.setItem('fruver_employees', JSON.stringify(users));
    renderUsers();
    showNotification('✅ Personal agregado');
    closeModal('user-modal');
}

function toggleUserRole(index) {
    const users = JSON.parse(localStorage.getItem('fruver_employees')) || [];
    users[index].role = users[index].role === 'admin' ? 'empleado' : 'admin';
    localStorage.setItem('fruver_employees', JSON.stringify(users));
    renderUsers();
    showNotification('🔄 Rol actualizado');
}

function deleteUser(index) {
    if (!confirm('¿Eliminar este usuario?')) return;
    const users = JSON.parse(localStorage.getItem('fruver_employees')) || [];
    users.splice(index, 1);
    localStorage.setItem('fruver_employees', JSON.stringify(users));
    renderUsers();
}
