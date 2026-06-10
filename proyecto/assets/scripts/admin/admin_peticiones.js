// ============================================================
// assets/scripts/admin/admin_peticiones.js
// FRUVER ERP — Gestión de Peticiones de Contacto
// Permite al administrador visualizar, cambiar estados (Pendiente, Revisada, Resuelta)
// y eliminar las solicitudes de contacto enviadas por los clientes.
// ============================================================

// ==========================================
// SECCIÓN 1: ALMACENAMIENTO LOCAL
// Cache de peticiones para evitar re-consultas innecesarias
// ==========================================

/** @type {Array} Cache local de todas las peticiones cargadas */
let allPeticiones = [];


// ==========================================
// SECCIÓN 2: CARGA DE DATOS DESDE SUPABASE
// ==========================================

/**
 * Carga las peticiones de contacto desde Supabase
 * y actualiza la tabla en el panel admin.
 * Se llama al entrar a la sección "Peticiones".
 */
async function loadPeticiones() {
    const tbody = document.getElementById('peticiones-list');
    if (!tbody) return;

    // Mostrar estado de carga en la tabla
    tbody.innerHTML = `
        <tr>
            <td colspan="7" style="text-align:center;padding:2.5rem;color:#999;">
                <i class="fa-solid fa-spinner fa-spin" style="font-size:1.5rem;color:var(--primary)"></i>
                <br><br>Cargando peticiones...
            </td>
        </tr>`;

    // Llamar a la API (definida en api_mock.js)
    const resultado = await mockGetContacts();

    if (resultado.success) {
        // Guardar en cache local
        allPeticiones = resultado.data || [];
        // Renderizar la tabla con los datos obtenidos
        renderPeticiones();
    } else {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;padding:2rem;color:var(--danger);">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    Error al cargar las peticiones. Intenta de nuevo.
                </td>
            </tr>`;
    }
}


// ==========================================
// SECCIÓN 3: RENDERIZADO DE LA TABLA
// Muestra las peticiones con filtro por estado
// ==========================================

/**
 * Renderiza la lista de peticiones en la tabla del admin.
 * Aplica el filtro de estado seleccionado en el dropdown.
 */
function renderPeticiones() {
    const tbody   = document.getElementById('peticiones-list');
    const filtro  = document.getElementById('filter-estado-peticion')?.value || 'todos';

    if (!tbody) return;

    // Aplicar filtro de estado
    const datos = filtro === 'todos'
        ? allPeticiones
        : allPeticiones.filter(p => p.estado === filtro);

    // Actualizar contadores del resumen superior
    actualizarContadoresPeticion();

    // Si no hay datos, mostrar mensaje vacío
    if (datos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;padding:2.5rem;color:#aaa;">
                    <i class="fa-solid fa-inbox" style="font-size:2rem;display:block;margin-bottom:8px;"></i>
                    No hay peticiones ${filtro !== 'todos' ? 'con estado "' + filtro + '"' : ''}.
                </td>
            </tr>`;
        return;
    }

    // Construir las filas HTML de la tabla
    tbody.innerHTML = datos.map((p, idx) => {
        // Formatear la fecha de solicitud para mostrar en español
        const fechaFormateada = p.fecha_solicitud
            ? new Date(p.fecha_solicitud + 'T00:00:00').toLocaleDateString('es-CO', {
                day: '2-digit', month: 'short', year: 'numeric'
              })
            : '—';

        // Truncar la petición si es muy larga (máx 80 chars en la tabla)
        const peticionCorta = p.peticion && p.peticion.length > 80
            ? p.peticion.substring(0, 80) + '...'
            : (p.peticion || '—');

        // Badge de color según el estado
        const badgeClase = {
            'pendiente': 'badge-warning',
            'revisada':  'badge-info',
            'resuelta':  'badge-success'
        }[p.estado] || 'badge-warning';

        return `
            <tr title="ID: ${p.id}">
                <td style="color:#aaa;font-size:0.85rem;">${idx + 1}</td>
                <td><strong>${escapeHtml(p.nombre || '—')}</strong></td>
                <td>
                    <a href="mailto:${escapeHtml(p.correo || '')}"
                       style="color:var(--primary);text-decoration:none;">
                        ${escapeHtml(p.correo || '—')}
                    </a>
                </td>
                <td>${escapeHtml(p.telefono || '—')}</td>
                <td>${fechaFormateada}</td>
                <td style="font-size:0.88rem;color:#555;" title="${escapeHtml(p.peticion || '')}">
                    ${escapeHtml(peticionCorta)}
                </td>
                <td>
                    <span class="badge ${badgeClase}">
                        ${(p.estado || 'pendiente').charAt(0).toUpperCase() + (p.estado || 'pendiente').slice(1)}
                    </span>
                </td>
                <td style="display:flex;gap:5px;">
                    <select onchange="cambiarEstadoPeticion('${p.id}', this.value)" style="padding:4px;border-radius:4px;border:1px solid #ddd;font-size:0.8rem;">
                        <option value="" disabled selected>Cambiar...</option>
                        <option value="pendiente" ${p.estado==='pendiente'?'disabled':''}>Pendiente</option>
                        <option value="revisada" ${p.estado==='revisada'?'disabled':''}>Revisada</option>
                        <option value="resuelta" ${p.estado==='resuelta'?'disabled':''}>Resuelta</option>
                    </select>
                    <button onclick="eliminarPeticion('${p.id}')" style="background:var(--danger);color:white;border:none;padding:5px 8px;border-radius:4px;cursor:pointer;" title="Eliminar">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}


// ==========================================
// SECCIÓN 4: CONTADORES DEL RESUMEN SUPERIOR
// ==========================================

/**
 * Actualiza los números del resumen (Pendientes, Revisadas, Resueltas)
 * contando los registros por estado desde el cache local.
 */
function actualizarContadoresPeticion() {
    const pendientes = allPeticiones.filter(p => p.estado === 'pendiente').length;
    const revisadas  = allPeticiones.filter(p => p.estado === 'revisada').length;
    const resueltas  = allPeticiones.filter(p => p.estado === 'resuelta').length;

    const elPend = document.getElementById('cnt-pendiente');
    const elRev  = document.getElementById('cnt-revisada');
    const elRes  = document.getElementById('cnt-resuelta');

    if (elPend) elPend.textContent = pendientes;
    if (elRev)  elRev.textContent  = revisadas;
    if (elRes)  elRes.textContent  = resueltas;
}


// ==========================================
// SECCIÓN 5: FUNCIÓN AUXILIAR — ESCAPAR HTML
// Previene inyección XSS al mostrar datos del usuario
// ==========================================

/**
 * Escapa caracteres especiales HTML para evitar XSS
 * @param {string} str - Texto a escapar
 * @returns {string} Texto seguro para insertar en innerHTML
 */
function escapeHtml(str) {
    if (typeof str !== 'string') return String(str || '');
    return str
        .replace(/&/g,  '&amp;')
        .replace(/</g,  '&lt;')
        .replace(/>/g,  '&gt;')
        .replace(/"/g,  '&quot;')
        .replace(/'/g,  '&#039;');
}


// ==========================================
// SECCIÓN 6: ACCIONES (ESTADO Y ELIMINAR)
// ==========================================

async function cambiarEstadoPeticion(id, nuevoEstado) {
    if (!nuevoEstado) return;
    
    // Llamar a API mock (agregada en api_mock.js)
    const res = await mockUpdateContactStatus(id, nuevoEstado);
    
    if (res.success) {
        showNotification(`✅ Petición #${id} marcada como ${nuevoEstado}`);
        loadPeticiones(); // Recargar datos
    } else {
        showNotification('❌ Error al cambiar estado', 'danger');
    }
}

async function eliminarPeticion(id) {
    if (!confirm(`¿Estás seguro de eliminar la petición #${id}?`)) return;

    const res = await mockDeleteContact(id);
    if (res.success) {
        showNotification(`✅ Petición #${id} eliminada`);
        loadPeticiones(); // Recargar datos
    } else {
        showNotification('❌ Error al eliminar petición', 'danger');
    }
}


// ==========================================
// SECCIÓN 7: INTEGRACIÓN CON EL PANEL ADMIN
// Se engancha al sistema de navegación existente (switchSection)
// ==========================================

// Sobrescribir la función switchSection para cargar peticiones
// cuando se navega a esa sección (sin romper el comportamiento original)
// Se usa DOMContentLoaded para garantizar que switchSection ya esté definida
document.addEventListener('DOMContentLoaded', function() {
    const originalSwitch = window.switchSection;
    if (typeof originalSwitch === 'function') {
        window.switchSection = function(sectionId, el) {
            // Llamar al original primero
            originalSwitch(sectionId, el);
            // Si se navega a peticiones, cargar los datos
            if (sectionId === 'peticiones') {
                loadPeticiones();
            }
        };
    }
});
