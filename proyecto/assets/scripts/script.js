// capturamos el formulario y el párrafo donde mostramos el mensaje
const form = document.getElementById('nombreform');
const mensaje = document.getElementById('mensaje');

// Añadimos un evento al formulario para cuando el usuario envie
form.addEventListener('submit',function(Event){
    //Evita que el formulario recargue la pagina 
    Event.preventDefault();
    
    //Capturamos el valor del campo texto
    const nombre =document.getElementById('nombre').value;
    //si el mensaje esta vacio, va a mostrar un mensaje 
    if (nombre){
        mensaje.textContent = `¡Hola, ${nombre}! Gracias Por Visitar Nuestro Sitio`;
    }else{
        mensaje.textContent = 'Por favor, Ingresa Tu Nombre';
    }

});