// ============================================================
// assets/scripts/contacto.js
// FRUVER ERP — Lógica del Formulario de Contacto / Peticiones
// Descripción: Validación en tiempo real y envío a Supabase
// Tabla destino: contact_requests
// ============================================================

// ==========================================
// SECCIÓN 1: REFERENCIAS A ELEMENTOS DEL DOM
// Se obtienen todos los campos del formulario
// ==========================================

/** @type {HTMLFormElement} Formulario principal */
const contactForm   = document.getElementById('contact-form');

/** @type {HTMLInputElement} Campo: Nombre completo */
const campoNombre   = document.getElementById('campo-nombre');

/** @type {HTMLInputElement} Campo: Correo electrónico */
const campoCorreo   = document.getElementById('campo-correo');

/** @type {HTMLInputElement} Campo: Teléfono */
const campoTelefono = document.getElementById('campo-telefono');

/** @type {HTMLTextAreaElement} Campo: Petición o mensaje */
const campoPeticion = document.getElementById('campo-peticion');

/** @type {HTMLInputElement} Campo: Fecha de solicitud */
const campoFecha    = document.getElementById('campo-fecha');

/** @type {HTMLInputElement} Campo: URL de Imagen */
const campoImagen   = document.getElementById('campo-imagen');

/** @type {HTMLElement} Caja de mensaje de éxito */
const successBox    = document.getElementById('success-box');

/** @type {HTMLButtonElement} Botón de envío */
const btnEnviar     = document.getElementById('btn-enviar');

/** @type {HTMLElement} Spinner de carga del botón */
const spinner       = document.getElementById('spinner');

/** @type {HTMLElement} Texto del botón de envío */
const btnText       = document.getElementById('btn-text');

/** @type {HTMLElement} Ícono del botón de envío */
const btnIcon       = document.getElementById('btn-icon');

/** @type {HTMLElement} Contador de caracteres de la petición */
const charCount     = document.getElementById('char-count');


// ==========================================
// SECCIÓN 2: INICIALIZACIÓN AL CARGAR LA PÁGINA
// Se ejecuta cuando el DOM está completamente listo
// ==========================================
document.addEventListener('DOMContentLoaded', () => {

    // Auto-rellenar la fecha de hoy en el campo de fecha
    autoFillFechaHoy();

    // Registrar todos los eventos de validación en tiempo real
    registrarEventosValidacion();

    // Registrar el evento de envío del formulario
    contactForm.addEventListener('submit', manejarEnvio);
});


// ==========================================
// SECCIÓN 3: AUTO-RELLENO DE FECHA
// Pone la fecha actual en el campo fecha_solicitud
// ==========================================

/**
 * Rellena automáticamente el campo de fecha con la fecha de hoy
 * en formato YYYY-MM-DD que requiere el input type="date"
 */
function autoFillFechaHoy() {
    const hoy = new Date();
    // Formato ISO: YYYY-MM-DD
    const año = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    campoFecha.value = `${año}-${mes}-${dia}`;
}


// ==========================================
// SECCIÓN 4: REGISTRO DE EVENTOS DE VALIDACIÓN
// Validación en tiempo real mientras el usuario escribe
// ==========================================

/**
 * Registra eventos 'input' y 'blur' en cada campo para
 * activar la validación mientras el usuario escribe
 */
function registrarEventosValidacion() {

    // Nombre: validar al escribir y al salir del campo
    campoNombre.addEventListener('input',  () => validarNombre());
    campoNombre.addEventListener('blur',   () => validarNombre());

    // Correo: validar al escribir y al salir del campo
    campoCorreo.addEventListener('input',  () => validarCorreo());
    campoCorreo.addEventListener('blur',   () => validarCorreo());

    // Teléfono: solo permitir dígitos y validar
    campoTelefono.addEventListener('input', () => {
        // Eliminar cualquier carácter que no sea número, +, -, espacio
        campoTelefono.value = campoTelefono.value.replace(/[^0-9+\-\s]/g, '');
        validarTelefono();
    });
    campoTelefono.addEventListener('blur', () => validarTelefono());

    // Petición: validar y actualizar contador de caracteres
    campoPeticion.addEventListener('input', () => {
        actualizarContadorCaracteres();
        validarPeticion();
    });
    campoPeticion.addEventListener('blur', () => validarPeticion());

    // Fecha: validar al cambiar
    campoFecha.addEventListener('change', () => validarFecha());
}


// ==========================================
// SECCIÓN 5: FUNCIONES DE VALIDACIÓN POR CAMPO
// Cada función retorna true si el campo es válido
// ==========================================

/**
 * Valida el campo NOMBRE
 * Regla: mínimo 3 caracteres, máximo 100
 * @returns {boolean} true si es válido
 */
function validarNombre() {
    const valor = campoNombre.value.trim();
    const valido = valor.length >= 3;
    setEstadoCampo(campoNombre, 'error-nombre', valido);
    return valido;
}

/**
 * Valida el campo CORREO ELECTRÓNICO
 * Regla: debe tener formato válido de email
 * @returns {boolean} true si es válido
 */
function validarCorreo() {
    const valor = campoCorreo.value.trim();
    // Expresión regular para validar email
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const valido = regexEmail.test(valor);
    setEstadoCampo(campoCorreo, 'error-correo', valido);
    return valido;
}

/**
 * Valida el campo TELÉFONO
 * Regla: entre 7 y 15 dígitos numéricos
 * @returns {boolean} true si es válido
 */
function validarTelefono() {
    const valor = campoTelefono.value.replace(/\s/g, '');
    const soloDigitos = valor.replace(/[+\-]/g, '');
    const valido = soloDigitos.length >= 7 && soloDigitos.length <= 15;
    setEstadoCampo(campoTelefono, 'error-telefono', valido);
    return valido;
}

/**
 * Valida el campo PETICIÓN
 * Regla: mínimo 20 caracteres, máximo 1000
 * @returns {boolean} true si es válido
 */
function validarPeticion() {
    const valor = campoPeticion.value.trim();
    const valido = valor.length >= 20;
    setEstadoCampo(campoPeticion, 'error-peticion', valido);
    return valido;
}

/**
 * Valida el campo FECHA DE SOLICITUD
 * Regla: debe ser una fecha válida y no estar vacía
 * @returns {boolean} true si es válido
 */
function validarFecha() {
    const valor = campoFecha.value;
    const valido = valor !== '' && !isNaN(new Date(valor));
    setEstadoCampo(campoFecha, 'error-fecha', valido);
    return valido;
}


// ==========================================
// SECCIÓN 6: FUNCIONES AUXILIARES DE UI
// ==========================================

/**
 * Aplica clases CSS 'valid' o 'invalid' a un campo
 * y muestra/oculta su mensaje de error
 *
 * @param {HTMLElement} campo   - El elemento input o textarea
 * @param {string}      errorId - ID del span con mensaje de error
 * @param {boolean}     valido  - Si el campo pasó la validación
 */
function setEstadoCampo(campo, errorId, valido) {
    const errorEl = document.getElementById(errorId);
    if (valido) {
        campo.classList.remove('invalid');
        campo.classList.add('valid');
        if (errorEl) errorEl.classList.remove('visible');
    } else {
        campo.classList.remove('valid');
        campo.classList.add('invalid');
        if (errorEl) errorEl.classList.add('visible');
    }
}

/**
 * Actualiza el contador de caracteres del campo petición
 * Cambia de color si se acerca al límite máximo
 */
function actualizarContadorCaracteres() {
    const cantidad = campoPeticion.value.length;
    charCount.textContent = cantidad;

    // Si supera 900 caracteres, mostrar en rojo como advertencia
    const contador = charCount.parentElement;
    if (cantidad > 900) {
        contador.classList.add('over');
    } else {
        contador.classList.remove('over');
    }
}

/**
 * Activa el estado de carga del botón (spinner visible)
 */
function mostrarCargando() {
    btnEnviar.disabled = true;
    spinner.style.display = 'block';
    btnIcon.style.display = 'none';
    btnText.textContent = 'Enviando...';
}

/**
 * Restaura el estado normal del botón de envío
 */
function ocultarCargando() {
    btnEnviar.disabled = false;
    spinner.style.display = 'none';
    btnIcon.style.display = 'inline';
    btnText.textContent = 'Enviar Petición';
}


// ==========================================
// SECCIÓN 7: MANEJO DEL ENVÍO DEL FORMULARIO
// Valida todos los campos y envía a Supabase
// ==========================================

/**
 * Intercepta el submit del formulario, valida todos los campos,
 * y si todo es correcto llama a la API de Supabase
 *
 * @param {Event} e - Evento submit del formulario
 */
async function manejarEnvio(e) {
    // Prevenir el comportamiento nativo del formulario (recarga de página)
    e.preventDefault();

    // Validar todos los campos antes de enviar
    const nombreOk   = validarNombre();
    const correoOk   = validarCorreo();
    const telOk      = validarTelefono();
    const peticionOk = validarPeticion();
    const fechaOk    = validarFecha();

    // Si algún campo no es válido, detener el envío
    if (!nombreOk || !correoOk || !telOk || !peticionOk || !fechaOk) {
        // Desplazar al primer campo inválido
        const primerInvalido = contactForm.querySelector('.invalid');
        if (primerInvalido) {
            primerInvalido.scrollIntoView({ behavior: 'smooth', block: 'center' });
            primerInvalido.focus();
        }
        return; // Salir sin enviar
    }

    // Construir el objeto de datos a enviar
    const datosPeticion = {
        nombre:          campoNombre.value.trim(),
        correo:          campoCorreo.value.trim().toLowerCase(),
        telefono:        campoTelefono.value.trim(),
        peticion:        campoPeticion.value.trim(),
        fecha_solicitud: campoFecha.value,
        imagen_url:      campoImagen ? campoImagen.value.trim() : null
    };

    // Mostrar el estado de carga en el botón
    mostrarCargando();

    try {
        // Llamar a la función de la API (definida en api_mock.js)
        const resultado = await mockSubmitContact(datosPeticion);

        if (resultado.success) {
            // Éxito: ocultar formulario y mostrar mensaje de confirmación
            contactForm.style.display = 'none';
            successBox.style.display  = 'block';
        } else {
            // Error del servidor: mostrar mensaje al usuario
            alert('❌ Error al enviar: ' + (resultado.message || 'Intenta de nuevo más tarde.'));
            ocultarCargando();
        }
    } catch (error) {
        // Error de red / excepción inesperada
        console.error('Error al enviar petición:', error);
        alert('❌ Error de conexión. Revisa tu internet e intenta nuevamente.');
        ocultarCargando();
    }
}


// ==========================================
// SECCIÓN 8: REINICIO DEL FORMULARIO
// Permite enviar otra petición sin recargar la página
// ==========================================

/**
 * Limpia el formulario y lo vuelve a mostrar
 * después de un envío exitoso
 */
function resetForm() {
    // Limpiar todos los campos
    contactForm.reset();

    // Quitar clases de validación visual
    const campos = contactForm.querySelectorAll('input, textarea');
    campos.forEach(c => {
        c.classList.remove('valid', 'invalid');
    });

    // Ocultar todos los mensajes de error
    const errores = contactForm.querySelectorAll('.field-error');
    errores.forEach(e => e.classList.remove('visible'));

    // Reiniciar el contador de caracteres
    charCount.textContent = '0';

    // Volver a poner la fecha de hoy
    autoFillFechaHoy();

    // Restaurar el botón
    ocultarCargando();

    // Alternar visibilidad: ocultar éxito, mostrar formulario
    successBox.style.display  = 'none';
    contactForm.style.display = 'block';
}
