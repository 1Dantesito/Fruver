//--- Taller y Recuperación de contraseña en login

// Seleccionamos el enlace "olvide contraseña" y el párrafo donde se mostrará el mensaje
const enlaceMensaje = document.querySelector('.olvide-contraseña');
const mensajerecuperacion = document.querySelector('#mensaje-recuperacion');

// Seleccionamos el párrafo donde se mostrará el mensaje de inicio de sesión
const mensajeAceptado = document.getElementById('MensajeInicio');

// Capturamos el formulario correctamente
const form = document.querySelector('.formulario-login');

// Validamos que el formulario exista antes de agregar eventos
if (form) {
    form.addEventListener('submit', function (event) {
        event.preventDefault(); // Evita que la página se recargue

        // Capturamos los valores de los campos
        const email = document.getElementById('email').value;
        const contrasena = document.getElementById('contraseña').value;


// Limpiamos clases antes de agregar una nueva, de no limpiar al momento de ingresar datos y borrar se queda de color verde y no pasa al rojo
        mensajeAceptado.classList.remove("error", "success");


        // Si ambos campos están llenos, muestra el mensaje
        if (email && contrasena) {
            mensajeAceptado.textContent = `¡Hola, ${email}! Gracias por visitar nuestro sitio.`;
            mensajeAceptado.classList.add("success"); // Agrega la clase de éxito para modificar los estilos en el css (verde)
        } else {
            mensajeAceptado.textContent = 'Por favor, ingresa tu correo y contraseña';
           mensajeAceptado.classList.add("error"); // Agrega la clase de error para modificar colores en css (rojo)
        }
    });
}

// Validamos que el enlace exista antes de agregar el evento
if (enlaceMensaje) {
    enlaceMensaje.addEventListener('click', function (event) {
        event.preventDefault();
        mensajerecuperacion.textContent = 'Hemos enviado un mensaje por correo';    


    });
}