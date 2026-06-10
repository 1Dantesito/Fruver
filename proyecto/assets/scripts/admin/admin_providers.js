// assets/scripts/admin/admin_providers.js

// ====================== PROVEEDORES ======================
function renderProviders() {
    const tbody = document.getElementById('providers-list');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (window.providers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#aaa;padding:2rem;">Sin proveedores registrados.</td></tr>';
        return;
    }
    window.providers.forEach((p, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${p.nombre}</strong></td>
            <td>${p.telefono}</td>
            <td>${p.email}</td>
            <td>${p.productos}</td>
            <td>
                <button onclick="editProvider(${index})" style="background:var(--info);color:#fff;border:none;padding:5px 10px;border-radius:6px;cursor:pointer;margin-right:4px;"><i class="fa-solid fa-pen"></i></button>
                <button onclick="deleteProvider(${index})" style="background:var(--danger);color:#fff;border:none;padding:5px 10px;border-radius:6px;cursor:pointer;"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function openProviderModal() { 
    document.getElementById('prov-modal-title').innerText = 'Agregar Proveedor';
    document.getElementById('provider-form').reset();
    document.getElementById('prov-index').value = '';
    document.getElementById('provider-modal').style.display = 'block';
}

function editProvider(index) {
    if (index === null) return;
    document.getElementById('prov-modal-title').innerText = 'Editar Proveedor';
    document.getElementById('prov-index').value = index;
    const p = window.providers[index];
    document.getElementById('prov-name').value = p.nombre;
    document.getElementById('prov-tel').value = p.telefono;
    document.getElementById('prov-email').value = p.email;
    document.getElementById('prov-products').value = p.productos;
    document.getElementById('provider-modal').style.display = 'block';
}

function submitProviderModal(e) {
    e.preventDefault();
    const index = document.getElementById('prov-index').value;
    const newProv = { 
        nombre: document.getElementById('prov-name').value, 
        telefono: document.getElementById('prov-tel').value, 
        email: document.getElementById('prov-email').value, 
        productos: document.getElementById('prov-products').value 
    };
    if (index !== '') window.providers[parseInt(index)] = newProv;
    else window.providers.push(newProv);

    mockUpdateProviders(window.providers).then(() => { 
        renderProviders(); 
        showNotification('✅ Proveedor guardado'); 
        closeModal('provider-modal');
    });
}

function deleteProvider(index) {
    if (!confirm('¿Eliminar proveedor?')) return;
    window.providers.splice(index, 1);
    mockUpdateProviders(window.providers).then(() => { renderProviders(); });
}
