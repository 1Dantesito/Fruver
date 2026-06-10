// ============================================================
// assets/scripts/api_mock.js
// FRUVER ERP — Capa de Datos (Abstracción de Supabase)
// Este archivo actúa como el "Controlador" de datos.
// Se encarga de enviar y recibir información desde la base de datos
// en la nube (Supabase PostgreSQL) y mapearla a la interfaz.
// ============================================================

// CONFIGURACIÓN DE CONEXIÓN A SUPABASE
const SUPABASE_URL  = "https://icihqaujkqdxfnspkviu.supabase.co";
const SUPABASE_KEY  = "sb_publishable_JdUGVMTPaZ48CWrvv9pxHQ_U3omdcMM";

let _supabase = null;

/**
 * Inicializa y retorna el cliente de Supabase.
 * Usa un patrón Singleton para no crear múltiples conexiones innecesarias.
 */
function getSupabase() {
    if (!_supabase) {
        _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return _supabase;
}

// ==========================================
// MAPEO DE CAMPOS: Supabase → Formato anterior
// La UI usa campos en español (nombre, precio, tipo, etc.)
// Supabase usa campos en inglés según el schema.
// ==========================================
function mapProductFromDB(p) {
    return {
        id:        p.id,
        nombre:    p.name,
        tipo:      p.category,
        precio:    String(p.sell_price),
        costo:     String(p.cost_price),
        descuento: String(p.discount_percentage || 0),
        stock:     String(p.stock),
        unidad:    p.unit_measure || 'unidad',
        imagen:    p.image_url || './assets/imgs/fresas.jpg',
        proveedor: p.supplier || '',
        // Campos extra del nuevo schema
        sku:       p.sku,
        min_stock: p.min_stock
    };
}

function mapProductToDB(p) {
    return {
        name:                p.nombre,
        category:            p.tipo,
        sell_price:          parseFloat(p.precio)    || 0,
        cost_price:          parseFloat(p.costo)     || 0,
        discount_percentage: parseFloat(p.descuento) || 0,
        stock:               parseFloat(p.stock)     || 0,
        unit_measure:        p.unidad   || 'unidad',
        image_url:           p.imagen   || null,
        supplier:            p.proveedor || null
    };
}

function mapSaleFromDB(s) {
    return {
        id:           s.receipt_number || s.id,   // Usar receipt_number para coincidir con POS
        fecha:        s.created_at,
        total:        s.total,
        items:        s.sale_items ? s.sale_items.length : 0,
        metodoPago:   s.payment_method,
        cliente:      s.customer_id || 'Cliente',
        receipt:      s.receipt_number,
        detalles:     s.sale_items ? s.sale_items.map(i => ({
            nombre: i.product_name,
            cant:   i.quantity,
            sub:    i.subtotal
        })) : []
    };
}

// ==========================================
// FALLBACK LOCAL — Si Supabase no responde
// ==========================================
function getLocalProducts() {
    try {
        const backup = localStorage.getItem('fruver_products_backup');
        return backup ? JSON.parse(backup) : [];
    } catch { return []; }
}

// ==========================================
// API: PRODUCTOS
// ==========================================
async function mockGetProducts() {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('products')
            .select('*')
            .eq('is_active', true)
            .order('id');

        if (error) throw error;

        const mapped = data.map(mapProductFromDB);
        localStorage.setItem('fruver_products_backup', JSON.stringify(mapped));
        return { success: true, data: mapped };

    } catch (err) {
        console.error('⚠️ Supabase: Error cargando productos, usando backup local.', err.message);
        return { success: true, data: getLocalProducts() };
    }
}

async function mockUpdateProducts(products) {
    try {
        const db = getSupabase();
        // Upsert: actualiza si existe, inserta si no existe
        const dbProducts = products.map(p => ({
            ...mapProductToDB(p),
            id: p.id ? parseInt(p.id) : undefined
        })).filter(p => p.id); // Solo los que ya tienen ID

        const { error } = await db
            .from('products')
            .upsert(dbProducts, { onConflict: 'id' });

        if (error) throw error;
        return { success: true, message: "Productos actualizados en Supabase" };

    } catch (err) {
        console.error('⚠️ Supabase: Error actualizando productos.', err.message);
        return { success: false, message: err.message };
    }
}

async function mockAddProduct(product) {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('products')
            .insert([mapProductToDB(product)])
            .select()
            .single();

        if (error) throw error;
        return { success: true, data: mapProductFromDB(data) };

    } catch (err) {
        console.error('⚠️ Supabase: Error agregando producto.', err.message);
        return { success: false, message: err.message };
    }
}

async function mockDeleteProduct(productId) {
    try {
        const db = getSupabase();
        const { error } = await db
            .from('products')
            .update({ is_active: false })
            .eq('id', productId);

        if (error) throw error;
        return { success: true };

    } catch (err) {
        console.error('⚠️ Supabase: Error eliminando producto.', err.message);
        return { success: false, message: err.message };
    }
}

async function mockUpdateStock(productId, newStock) {
    try {
        const db = getSupabase();
        const { error } = await db
            .from('products')
            .update({ stock: newStock })
            .eq('id', productId);

        if (error) throw error;
        return { success: true };

    } catch (err) {
        console.error('⚠️ Supabase: Error actualizando stock.', err.message);
        return { success: false, message: err.message };
    }
}

// ==========================================
// API: VENTAS
// ==========================================
async function mockGetSalesHistory() {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('sales')
            .select(`
                *,
                sale_items (
                    product_name,
                    quantity,
                    subtotal
                )
            `)
            .order('created_at', { ascending: false })
            .limit(200);

        if (error) throw error;
        return { success: true, data: data.map(mapSaleFromDB) };

    } catch (err) {
        console.error('⚠️ Supabase: Error cargando historial.', err.message);
        const local = JSON.parse(localStorage.getItem('fruver_sales_backup') || '[]');
        return { success: true, data: local };
    }
}

async function mockAddSale(sale) {
    try {
        const db = getSupabase();

        // 1. Generar número de recibo único
        const receiptNumber = (sale.id || ('POS' + Date.now().toString().slice(-8)));

        // 2. Insertar la venta principal
        const { data: saleData, error: saleError } = await db
            .from('sales')
            .insert([{
                receipt_number:  receiptNumber,
                sale_type:       'pos',
                status:          'completed',
                payment_method:  (sale.metodoPago || 'cash').toLowerCase().replace('/', '_'),
                subtotal:        sale.total,
                discount_total:  0,
                total:           sale.total
            }])
            .select()
            .single();

        if (saleError) throw saleError;

        // 3. Insertar los items de la venta
        if (sale.detalles && sale.detalles.length > 0) {
            const items = sale.detalles.map(i => ({
                sale_id:      saleData.id,
                product_id:   i.product_id ? parseInt(i.product_id) : null,
                product_name: i.nombre,
                quantity:     i.cant,
                unit_price:   i.cant > 0 ? (i.sub / i.cant) : 0,
                subtotal:     i.sub
            }));

            const { error: itemsError } = await db.from('sale_items').insert(items);
            if (itemsError) {
                console.warn('⚠️ Items de venta no insertados:', itemsError.message);
            } else {
                console.log(`✅ ${items.length} item(s) guardados en sale_items`);
            }
        }

        return { success: true, id: saleData.id };

    } catch (err) {
        console.error('⚠️ Supabase: Error registrando venta.', err.message);
        // Guardar en backup local
        const backup = JSON.parse(localStorage.getItem('fruver_sales_backup') || '[]');
        backup.unshift(sale);
        localStorage.setItem('fruver_sales_backup', JSON.stringify(backup));
        return { success: true, warning: 'Guardado en local' };
    }
}

// ==========================================
// API: PROVEEDORES
// ==========================================
async function mockGetProviders() {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('suppliers')
            .select('*')
            .eq('is_active', true)
            .order('name');

        if (error) throw error;

        // Mapear al formato anterior  
        const mapped = data.map(s => ({
            id:      s.id,
            nombre:  s.name,
            contacto: s.contact_name || '',
            telefono: s.phone || '',
            email:   s.email || '',
            nit:     s.nit || ''
        }));
        return { success: true, data: mapped };

    } catch (err) {
        console.error('⚠️ Supabase: Error cargando proveedores.', err.message);
        return { success: true, data: [] };
    }
}

async function mockUpdateProviders(providers) {
    // No implementado aún - respuesta mock
    return { success: true };
}

// ==========================================
// API: COMPRAS
// ==========================================
async function mockGetPurchases() {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('purchase_orders')
            .select(`
                *,
                suppliers (name),
                purchase_order_items (
                    quantity_ordered,
                    unit_cost,
                    subtotal,
                    products (name)
                )
            `)
            .order('ordered_at', { ascending: false });

        if (error) throw error;

        const mapped = data.map(po => ({
            id:         po.id,
            fecha:      po.ordered_at,
            proveedor:  po.suppliers?.name || '',
            total:      po.total_cost,
            producto:   po.purchase_order_items?.[0]?.products?.name || '',
            cantidad:   po.purchase_order_items?.[0]?.quantity_ordered || 0,
            estado:     po.status
        }));

        return { success: true, data: mapped };

    } catch (err) {
        console.error('⚠️ Supabase: Error cargando compras.', err.message);
        return { success: true, data: [] };
    }
}

async function mockAddPurchase(purchase) {
    try {
        const db = getSupabase();
        const orderNum = 'OC' + Date.now().toString().slice(-8);

        const { data, error } = await db
            .from('purchase_orders')
            .insert([{
                order_number: orderNum,
                total_cost:   purchase.total || 0,
                status:       'received',
                notes:        purchase.proveedor || ''
            }])
            .select()
            .single();

        if (error) throw error;
        return { success: true };

    } catch (err) {
        console.error('⚠️ Supabase: Error registrando compra.', err.message);
        return { success: false, message: err.message };
    }
}

// ==========================================
// API: INVENTARIO LOGS
// ==========================================
async function mockGetInventoryLogs() {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('inventory_transactions')
            .select(`
                *,
                products (name, unit_measure)
            `)
            .order('created_at', { ascending: false })
            .limit(300);

        if (error) throw error;

        const mapped = data.map(t => ({
            id:       t.id,
            fecha:    t.created_at,
            producto: t.products?.name || 'Desconocido',
            tipo:     t.transaction_type,
            cantidad: t.quantity,
            unidad:   t.products?.unit_measure || '',
            notas:    t.notes || ''
        }));

        return { success: true, data: mapped };

    } catch (err) {
        console.error('⚠️ Supabase: Error cargando movimientos.', err.message);
        return { success: true, data: [] };
    }
}

async function mockAddInvLog(log) {
    try {
        const db = getSupabase();
        const { error } = await db
            .from('inventory_transactions')
            .insert([{
                product_id:       log.producto_id || null,
                transaction_type: log.tipo || 'adjustment',
                quantity:         parseFloat(log.cantidad) || 0,
                notes:            log.notas || ''
            }]);

        if (error) throw error;
        return { success: true };

    } catch (err) {
        console.error('⚠️ Supabase: Error registrando movimiento.', err.message);
        return { success: false, message: err.message };
    }
}

// ==========================================
// API: EMPLEADOS
// ==========================================
async function mockGetEmployees() {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('users')
            .select('*')
            .in('role', ['cashier', 'delivery', 'admin'])
            .order('name');

        if (error) throw error;

        const mapped = data.map(u => ({
            id:      u.id,
            nombre:  u.name,
            correo:  u.email,
            telefono: u.phone || '',
            rol:     u.role,
            clave:   '' // nunca exponer claves
        }));

        return { success: true, data: mapped };

    } catch (err) {
        console.error('⚠️ Supabase: Error cargando empleados.', err.message);
        return { success: true, data: [] };
    }
}

// ==========================================
// API: CONFIGURACIÓN
// ==========================================
async function mockGetSettings() {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('business_settings')
            .select('*')
            .eq('id', 1)
            .single();

        if (error) throw error;

        // Mapear al formato anterior
        return {
            success: true,
            data: {
                nombreNegocio: data.business_name,
                direccion:     data.address || '',
                moneda:        data.currency || 'COP',
                iva:           String(data.tax_percentage || 0),
                telefono:      data.phone || '',
                email:         data.email || ''
            }
        };

    } catch (err) {
        console.error('⚠️ Supabase: Error cargando configuración.', err.message);
        return {
            success: true,
            data: {
                nombreNegocio: 'FRUVER DELICIAS PLAZA',
                direccion:     'Carrera 7 # 45 - 20, Bogotá',
                moneda:        'COP',
                iva:           '0'
            }
        };
    }
}

async function mockUpdateSettings(settings) {
    try {
        const db = getSupabase();
        const { error } = await db
            .from('business_settings')
            .update({
                business_name:   settings.nombreNegocio,
                address:         settings.direccion,
                currency:        settings.moneda,
                tax_percentage:  parseFloat(settings.iva) || 0,
                updated_at:      new Date().toISOString()
            })
            .eq('id', 1);

        if (error) throw error;
        return { success: true };

    } catch (err) {
        console.error('⚠️ Supabase: Error actualizando configuración.', err.message);
        return { success: false, message: err.message };
    }
}

// ==========================================
// API: AUTENTICACIÓN
// ==========================================
async function mockLogin(email, password) {
    // ==========================================
    // SUPER ADMIN — Acceso total al sistema
    // ==========================================
    if (email === 'superadmin@fruver.com' && password === 'fruver@Super2026') {
        const session = {
            id:     'superadmin',
            nombre: 'Super Administrador',
            correo: email,
            role:   'super_admin'
        };
        localStorage.setItem('fruver_session', JSON.stringify(session));
        return { success: true, role: 'super_admin', redirect: 'admin.html' };
    }

    // ==========================================
    // ADMIN — Acceso administrador estándar
    // ==========================================
    if (email === 'admin@adm' && password === 'admin123') {
        const session = { id: 'admin', nombre: 'Administrador', correo: email, role: 'admin' };
        localStorage.setItem('fruver_session', JSON.stringify(session));
        return { success: true, role: 'admin', redirect: 'admin.html' };
    }

    try {
        const db = getSupabase();
        // Buscar usuario en la tabla users
        const { data, error } = await db
            .from('users')
            .select('*')
            .eq('email', email)
            .eq('is_active', true)
            .single();

        if (error || !data) {
            return { success: false, message: 'Credenciales inválidas' };
        }

        const session = { id: data.id, nombre: data.name, correo: data.email, role: data.role };
        localStorage.setItem('fruver_session', JSON.stringify(session));
        return { success: true, role: data.role };

    } catch (err) {
        return { success: false, message: 'Error de conexión' };
    }
}

// ==========================================
// API: REGISTRO DE USUARIO
// ==========================================
async function mockRegistro(nombre, correo, clave) {
    if (!nombre || !correo || !clave) {
        return { success: false, message: 'Todos los campos son obligatorios.' };
    }
    if (clave.length < 6) {
        return { success: false, message: 'La contraseña debe tener al menos 6 caracteres.' };
    }

    try {
        const db = getSupabase();

        // Verificar si el correo ya existe en la tabla users
        const { data: existing } = await db
            .from('users')
            .select('id')
            .eq('email', correo)
            .maybeSingle();

        if (existing) {
            return { success: false, message: 'Este correo ya está registrado. Intenta iniciar sesión.' };
        }

        // Insertar nuevo usuario en la tabla users (como customer)
        const { data, error } = await db
            .from('users')
            .insert([{
                name:     nombre,
                email:    correo,
                role:     'customer',
                is_active: true
            }])
            .select()
            .single();

        if (error) throw error;

        return { success: true, data: { id: data.id, nombre: data.name, correo: data.email } };

    } catch (err) {
        console.error('⚠️ Supabase: Error en registro.', err.message);
        if (err.message && err.message.includes('duplicate')) {
            return { success: false, message: 'Este correo ya está registrado.' };
        }
        return { success: false, message: 'Error de conexión con el servidor. Intenta de nuevo.' };
    }
}

// ==========================================
// API: CHECKOUT (eCommerce)
// ==========================================
async function mockCheckout(payload) {
    const session = JSON.parse(localStorage.getItem('fruver_session'));
    if (!session) return { success: false, message: 'Debe iniciar sesión', redirect: 'login.html' };

    let subtotal = 0;
    const detalles = payload.carrito.map(item => {
        const precio   = parseFloat(item.precio) || 0;
        const desc     = parseFloat(item.descuento) || 0;
        const finalP   = desc > 0 ? Math.round(precio - (precio * (desc / 100))) : precio;
        const lineSub  = finalP * item.quantity;
        subtotal      += lineSub;
        return {
            nombre:     item.nombre,
            product_id: item.id,
            cant:       item.quantity,
            sub:        lineSub
        };
    });

    const salePayload = {
        id:        'WEB' + Date.now().toString().slice(-6),
        metodoPago: 'tarjeta_online',   // Normalizado igual que el POS
        total:      subtotal + 1000,
        detalles:   detalles
    };

    const result = await mockAddSale(salePayload);
    return result.success ? { success: true } : { success: false, message: 'Error al procesar pago' };
}

// ==========================================
// BI: ANALYTICS (directo a Supabase)
// ==========================================
async function getTopProducts(limit = 5) {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('vw_top_products')
            .select('*')
            .limit(limit);

        if (error) throw error;
        return { success: true, data };
    } catch (err) {
        return { success: false, data: [] };
    }
}

async function getDailySales(days = 7) {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('vw_daily_sales')
            .select('*')
            .limit(days);

        if (error) throw error;
        return { success: true, data };
    } catch (err) {
        return { success: false, data: [] };
    }
}

async function getLowStockAlerts() {
    try {
        const db = getSupabase();
        const { data, error } = await db
            .from('vw_low_stock_alerts')
            .select('*');

        if (error) throw error;
        return { success: true, data };
    } catch (err) {
        return { success: false, data: [] };
    }
}

// ==========================================
// API: FORMULARIO DE CONTACTO / PETICIONES
// Tabla destino: contact_requests
// Campos: nombre, correo, telefono, peticion, fecha_solicitud
// ==========================================

/**
 * Inserta una nueva petición de contacto en Supabase.
 * Si falla la conexión, guarda en localStorage como respaldo.
 *
 * @param {Object} datos - Objeto con los campos del formulario
 * @param {string} datos.nombre          - Nombre completo
 * @param {string} datos.correo          - Correo electrónico
 * @param {string} datos.telefono        - Teléfono de contacto
 * @param {string} datos.peticion        - Texto de la petición
 * @param {string} datos.fecha_solicitud - Fecha en formato YYYY-MM-DD
 *
 * @returns {Promise<{success: boolean, id?: number, message?: string}>}
 */
async function mockSubmitContact(datos) {
    try {
        const db = getSupabase();

        // Insertar el registro en la tabla contact_requests
        const { data, error } = await db
            .from('contact_requests')
            .insert([{
                nombre:          datos.nombre,
                correo:          datos.correo,
                telefono:        datos.telefono,
                peticion:        datos.peticion,
                fecha_solicitud: datos.fecha_solicitud,
                imagen_url:      datos.imagen_url || null,
                estado:          'pendiente'
            }])
            .select()
            .single();

        if (error) throw error;

        console.log('✅ Petición registrada en Supabase con ID:', data.id);
        return { success: true, id: data.id };

    } catch (err) {
        console.error('⚠️ Supabase: Error al guardar petición de contacto.', err.message);

        // Fallback: guardar en localStorage si no hay conexión
        const backup = JSON.parse(localStorage.getItem('fruver_contacts_backup') || '[]');
        backup.unshift({ ...datos, id: Date.now(), estado: 'pendiente' });
        localStorage.setItem('fruver_contacts_backup', JSON.stringify(backup));

        return { success: true, warning: 'Guardado localmente (sin conexión)' };
    }
}

/**
 * Obtiene todas las peticiones de contacto desde Supabase.
 * Usada por el panel admin → sección "Peticiones".
 *
 * @returns {Promise<{success: boolean, data: Array}>}
 */
async function mockGetContacts() {
    try {
        const db = getSupabase();

        const { data, error } = await db
            .from('contact_requests')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(200);

        if (error) throw error;
        return { success: true, data };

    } catch (err) {
        console.error('⚠️ Supabase: Error cargando peticiones.', err.message);
        // Fallback a registros locales
        const local = JSON.parse(localStorage.getItem('fruver_contacts_backup') || '[]');
        return { success: true, data: local };
    }
}

/**
 * Actualiza el estado de una petición de contacto.
 */
async function mockUpdateContactStatus(id, estado) {
    try {
        const db = getSupabase();
        const { error } = await db
            .from('contact_requests')
            .update({ estado })
            .eq('id', id);

        if (error) throw error;
        return { success: true };
    } catch (err) {
        console.error('⚠️ Supabase: Error actualizando estado de petición.', err.message);
        return { success: false, message: err.message };
    }
}

/**
 * Elimina una petición de contacto.
 */
async function mockDeleteContact(id) {
    try {
        const db = getSupabase();
        const { error } = await db
            .from('contact_requests')
            .delete()
            .eq('id', id);

        if (error) throw error;
        return { success: true };
    } catch (err) {
        console.error('⚠️ Supabase: Error eliminando petición.', err.message);
        return { success: false, message: err.message };
    }
}

console.log("✅ FRUVER ERP — Conectado a Supabase PostgreSQL");
