// ============================================================
// NEGOCIO - Nombre e imagen del negocio en el menú lateral
// Todas las páginas cargan este archivo.
// ============================================================

// Revisa que la imagen sea una imagen en formato de texto (data URL) PNG, JPG o WebP. Es más seguro.
function imagenValida(direccion) {
    // Debe ser un texto que empiece con "data:image/" y termine con letras y números de Base64.
    return typeof direccion === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(direccion);
}

// Pone el nombre y la imagen del negocio en el menú lateral.
function aplicarNegocio(negocio) {
    // Buscamos el nombre, la imagen y el texto del bloque del negocio.
    const nombre = document.querySelector('.bussiness__name');
    const imagen = document.querySelector('.bussiness__img');
    const texto = document.querySelector('.bussiness__text');
    // Si la página no tiene ese bloque, terminamos.
    if (!nombre || !imagen) return;
    // Corregimos la falta de ortografía del texto de abajo.
    if (texto) texto.textContent = 'My business';
    // Si no hay datos del negocio, dejamos lo que dice el HTML.
    if (!negocio) return;
    // Si el negocio tiene nombre, lo escribimos. "textContent" no deja pasar etiquetas HTML.
    if (typeof negocio.nombre === 'string' && negocio.nombre !== '') nombre.textContent = negocio.nombre;
    // Si el negocio tiene una imagen válida, la mostramos. Si no, dejamos la imagen vacía.
    if (imagenValida(negocio.imagen)) {
        imagen.src = negocio.imagen;
        imagen.alt = nombre.textContent;
    } else {
        imagen.removeAttribute('src');
        imagen.alt = '';
    }
}

// Lee los datos guardados y aplica el nombre y la imagen del negocio.
async function cargarNegocio() {
    // Si falta el puente de main.js, no hacemos nada.
    if (!window.veyro) return;
    // "try" intenta hacer algo. Si falla, salta a "catch".
    try {
        // Leemos los datos y buscamos el negocio dentro de los ajustes.
        const datos = await window.veyro.leerDatos();
        aplicarNegocio(datos.ajustes ? datos.ajustes.negocio : null);
    } catch (error) {
        // Si falla, la página sigue funcionando con el nombre del HTML.
        console.error('No se pudo cargar el negocio:', error);
    }
}

// Al presionar el bloque del negocio, vamos a Settings.
function activarBloqueDelNegocio() {
    // Buscamos el bloque y el enlace a Settings del menú.
    const bloque = document.querySelector('.bussiness');
    const enlace = document.querySelector('a.nav__link[href$="settings.html"]');
    // Si falta alguno de los dos, terminamos. En la página Settings el enlace vale "#" y tampoco se usa.
    if (!bloque || !enlace) return;
    // El bloque se comporta como un enlace.
    bloque.style.cursor = 'pointer';
    bloque.setAttribute('role', 'link');
    bloque.setAttribute('title', 'Settings');
    // Al hacer clic, vamos a la dirección del enlace.
    bloque.addEventListener('click', () => { window.location.href = enlace.getAttribute('href'); });
}

// Ejecutamos las dos funciones al cargar la página.
activarBloqueDelNegocio();
cargarNegocio();
