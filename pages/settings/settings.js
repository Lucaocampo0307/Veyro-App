// ============================================================
// SETTINGS - Negocio, copia de seguridad, restauración y borrado de datos
// ============================================================

// ---------- 1. DATOS ----------

// Imagen del negocio que se está viendo. Es un texto (data URL). Si no hay imagen, vale "".
let imagenActual = '';

// Temporizador del aviso. Sirve para que el aviso se esconda solo.
let temporizadorAviso = null;

// Copia de seguridad leída del archivo, a la espera de que el usuario confirme.
let respaldoPendiente = null;

// Tamaño máximo de la imagen elegida, antes de reducirla: 5 MB.
const TAMANO_MAXIMO = 5 * 1024 * 1024;

// Tamaño al que se reduce la imagen del negocio: 256 píxeles en su lado más largo.
const LADO_DE_LA_IMAGEN = 256;

// Listas que debe tener una copia de seguridad. Cada elemento de una lista debe tener un "id".
const LISTAS_DEL_RESPALDO = [
    'productos', 'categorias', 'movimientos', 'categoriasMovimientos',
    'proveedores', 'comprasProveedores', 'pagosProveedores', 'deudores', 'cobrosDeudores'
];

// ---------- 2. ELEMENTOS DE LA PÁGINA ----------
// Buscamos cada elemento por su "id" y lo guardamos con un nombre fácil.

// Tarjeta del negocio.
const campoNombre = document.getElementById('business-name');
const vistaImagen = document.getElementById('business-preview');
const marcadorImagen = document.getElementById('business-placeholder');
const botonElegirImagen = document.getElementById('business-choose');
const botonQuitarImagen = document.getElementById('business-remove');
const campoArchivo = document.getElementById('business-file');
const errorNegocio = document.getElementById('business-error');
const botonGuardarNegocio = document.getElementById('business-save');

// Tarjeta de copia de seguridad.
const botonRespaldo = document.getElementById('backup-btn');
const botonRestaurar = document.getElementById('restore-btn');

// Modal de restauración. Un "modal" es una ventana que aparece encima de la página.
const modalRestaurar = document.getElementById('restore-dialog');
const textoResumen = document.getElementById('restore-summary');
const botonCancelarRestaurar = document.getElementById('restore-cancel');
const botonAceptarRestaurar = document.getElementById('restore-accept');

// Tarjeta y modal de borrado.
const botonBorrarTodo = document.getElementById('delete-all-btn');
const modalBorrar = document.getElementById('delete-dialog');
const campoConfirmacion = document.getElementById('delete-confirm-input');
const errorBorrar = document.getElementById('delete-error');
const botonRespaldoPrevio = document.getElementById('delete-backup-btn');
const botonCancelarBorrar = document.getElementById('delete-cancel');
const botonAceptarBorrar = document.getElementById('delete-accept');

// Aviso flotante.
const aviso = document.getElementById('toast');

// ---------- 3. FUNCIONES AUXILIARES ----------

// Devuelve la fecha de hoy como texto "2026-10-25" (año-mes-día).
function fechaDeHoy() {
    // Creamos un objeto con la fecha y hora de este momento.
    const ahora = new Date();
    // Tomamos el año, el mes y el día de la hora local.
    const anio = ahora.getFullYear();
    // Los meses de JavaScript van de 0 a 11. Por eso sumamos 1.
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    // "padStart" agrega un cero adelante: 5 pasa a "05".
    const dia = String(ahora.getDate()).padStart(2, '0');
    // Unimos las tres partes.
    return anio + '-' + mes + '-' + dia;
}

// Convierte "2026-10-12" en "12/10/2026".
function formatearFecha(fechaIso) {
    const partes = fechaIso.split('-');
    return partes[2] + '/' + partes[1] + '/' + partes[0];
}

// Muestra un mensaje de error rojo.
function mostrarError(elemento, texto) {
    // Escribimos el texto y hacemos visible el elemento.
    elemento.textContent = texto;
    elemento.hidden = false;
}

// Oculta el mensaje de error.
function ocultarError(elemento) {
    // Borramos el texto y escondemos el elemento.
    elemento.textContent = '';
    elemento.hidden = true;
}

// Muestra un aviso flotante abajo de la pantalla. Se esconde solo a los 4 segundos.
function mostrarAviso(texto) {
    // Escribimos el texto y hacemos visible el aviso.
    aviso.textContent = texto;
    aviso.hidden = false;
    // Si había un temporizador anterior, lo cancelamos.
    clearTimeout(temporizadorAviso);
    // Escondemos el aviso después de 4000 milisegundos (4 segundos).
    temporizadorAviso = setTimeout(() => { aviso.hidden = true; }, 4000);
}

// Va a la página de inicio. La usamos después de restaurar o borrar.
function irAInicio() {
    window.location.href = '../../index.html';
}

// Devuelve la imagen elegida, reducida a 256 píxeles. Devuelve una promesa con el texto de la imagen.
function reducirImagen(archivo) {
    // Una "Promise" es una promesa: el resultado llega más tarde, cuando la imagen termina de cargar.
    return new Promise((resolver, rechazar) => {
        // Leemos el archivo como texto (data URL).
        const lector = new FileReader();
        lector.onerror = () => rechazar(new Error('No se pudo leer el archivo.'));
        lector.onload = () => {
            // Cargamos la imagen para saber su tamaño.
            const imagen = new Image();
            imagen.onerror = () => rechazar(new Error('El archivo no es una imagen válida.'));
            imagen.onload = () => {
                // Calculamos cuánto hay que achicarla. Nunca la agrandamos.
                const escala = Math.min(1, LADO_DE_LA_IMAGEN / Math.max(imagen.width, imagen.height));
                const ancho = Math.max(1, Math.round(imagen.width * escala));
                const alto = Math.max(1, Math.round(imagen.height * escala));
                // Dibujamos la imagen en un lienzo del tamaño nuevo.
                const lienzo = document.createElement('canvas');
                lienzo.width = ancho;
                lienzo.height = alto;
                lienzo.getContext('2d').drawImage(imagen, 0, 0, ancho, alto);
                // Las fotos JPG quedan JPG. Todo lo demás queda PNG, para conservar la transparencia.
                const tipo = archivo.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
                resolver(lienzo.toDataURL(tipo, 0.85));
            };
            imagen.src = lector.result;
        };
        lector.readAsDataURL(archivo);
    });
}

// Revisa una copia de seguridad. Devuelve un texto con el problema, o "" si está bien.
function validarRespaldo(objeto) {
    // Debe ser un objeto de Veyro, versión 1.
    if (!objeto || typeof objeto !== 'object' || objeto.app !== 'veyro') return 'This file is not a Veyro backup.';
    if (objeto.version !== 1) return 'This backup has an unsupported version.';
    // Debe traer los datos.
    const datos = objeto.datos;
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return 'This backup has no data.';
    // Cada lista debe ser una lista de elementos con "id".
    for (const nombre of LISTAS_DEL_RESPALDO) {
        if (datos[nombre] === undefined) continue;
        if (!Array.isArray(datos[nombre]) || !datos[nombre].every((x) => x && typeof x === 'object' && Number.isFinite(x.id))) {
            return 'This backup is damaged (' + nombre + ').';
        }
    }
    // Los ajustes deben ser un objeto. Si hay imagen del negocio, debe ser una imagen válida.
    if (datos.ajustes !== undefined) {
        if (!datos.ajustes || typeof datos.ajustes !== 'object' || Array.isArray(datos.ajustes)) return 'This backup is damaged (ajustes).';
        const negocio = datos.ajustes.negocio;
        if (negocio && negocio.imagen && !imagenValida(negocio.imagen)) return 'This backup is damaged (business image).';
    }
    // Todo está bien.
    return '';
}

// ---------- 4. NEGOCIO ----------

// Muestra la imagen del negocio, o un marcador si no hay imagen.
function dibujarImagen() {
    // Si hay imagen, la mostramos y escondemos el marcador.
    if (imagenActual) {
        vistaImagen.src = imagenActual;
        vistaImagen.hidden = false;
        marcadorImagen.hidden = true;
    } else {
        vistaImagen.removeAttribute('src');
        vistaImagen.hidden = true;
        marcadorImagen.hidden = false;
    }
}

// Llena los campos con el nombre y la imagen guardados.
async function llenarTarjetaNegocio() {
    // Leemos los datos guardados y buscamos el negocio.
    const datos = await window.veyro.leerDatos();
    const negocio = datos.ajustes && datos.ajustes.negocio ? datos.ajustes.negocio : {};
    // Si no hay nombre guardado, mostramos el que se ve en el menú.
    campoNombre.value = negocio.nombre || document.querySelector('.bussiness__name').textContent;
    // La imagen guardada, si es válida.
    imagenActual = imagenValida(negocio.imagen) ? negocio.imagen : '';
    dibujarImagen();
}

// Al presionar "Choose image", abrimos el selector de archivos.
botonElegirImagen.addEventListener('click', () => campoArchivo.click());

// Al elegir un archivo, lo revisamos y lo reducimos.
campoArchivo.addEventListener('change', async () => {
    // Tomamos el archivo elegido. Si no hay, terminamos.
    const archivo = campoArchivo.files[0];
    if (!archivo) return;
    // Borramos errores viejos.
    ocultarError(errorNegocio);
    // Revisamos el formato y el tamaño.
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(archivo.type)) return mostrarError(errorNegocio, 'Choose a PNG, JPG or WebP image.');
    if (archivo.size > TAMANO_MAXIMO) return mostrarError(errorNegocio, 'The image is too big. The limit is 5 MB.');
    // "try" intenta hacer algo. Si falla, salta a "catch".
    try {
        // Reducimos la imagen y la mostramos. Todavía no se guarda: falta presionar "Save".
        imagenActual = await reducirImagen(archivo);
        dibujarImagen();
    } catch (error) {
        mostrarError(errorNegocio, 'Could not read that image. Try another one.');
    }
    // Vaciamos el selector, para poder elegir el mismo archivo otra vez.
    campoArchivo.value = '';
});

// Al presionar "Remove image", quitamos la imagen de la vista. Falta presionar "Save".
botonQuitarImagen.addEventListener('click', () => {
    imagenActual = '';
    dibujarImagen();
});

// Al presionar "Save", guardamos el nombre y la imagen.
botonGuardarNegocio.addEventListener('click', async () => {
    // Leemos el nombre y quitamos espacios sobrantes.
    const nombre = campoNombre.value.trim().replace(/\s+/g, ' ');
    // El nombre no puede estar vacío.
    if (nombre === '') return mostrarError(errorNegocio, 'Write a business name.');
    // "try" intenta hacer algo. Si falla, salta a "catch".
    try {
        // Leemos los datos otra vez, para no pisar nada, y cambiamos solo el negocio.
        const datos = await window.veyro.leerDatos();
        datos.ajustes = datos.ajustes || {};
        datos.ajustes.negocio = { nombre: nombre, imagen: imagenActual };
        // Guardamos en el archivo.
        await window.veyro.guardarDatos(datos);
        // Cambiamos el menú de esta página al instante.
        aplicarNegocio(datos.ajustes.negocio);
        ocultarError(errorNegocio);
        mostrarAviso('Business saved.');
    } catch (error) {
        console.error('No se pudo guardar:', error);
        mostrarError(errorNegocio, 'Could not save. Please try again.');
    }
});

// ---------- 5. COPIA DE SEGURIDAD ----------

// Crea una copia de seguridad en el lugar que elija el usuario. Devuelve true si se guardó.
async function crearRespaldo() {
    // "try" intenta hacer algo. Si falla, salta a "catch".
    try {
        // Leemos todos los datos ahora mismo.
        const datos = await window.veyro.leerDatos();
        // Los envolvemos con una marca de Veyro, la versión y la fecha.
        const respaldo = { app: 'veyro', version: 1, fecha: new Date().toISOString(), datos: datos };
        // Le pedimos a main.js que abra "Guardar como" y escriba el archivo.
        const resultado = await window.veyro.exportarArchivo(
            'veyro-backup-' + fechaDeHoy() + '.json',
            JSON.stringify(respaldo, null, 2),
            { titulo: 'Back up data', extension: 'json', descripcion: 'Veyro backup' }
        );
        // Si el usuario eligió un lugar y se guardó, avisamos.
        if (resultado.estado === 'guardado') {
            mostrarAviso('Backup saved.');
            return true;
        }
    } catch (error) {
        console.error('No se pudo crear la copia:', error);
        mostrarAviso('Could not save the backup.');
    }
    // El usuario canceló o falló.
    return false;
}

// Al presionar "Back up data", creamos la copia.
botonRespaldo.addEventListener('click', crearRespaldo);

// Al presionar "Restore backup", dejamos elegir un archivo y mostramos su resumen.
botonRestaurar.addEventListener('click', async () => {
    // "try" intenta hacer algo. Si falla, salta a "catch".
    try {
        // Le pedimos a main.js que abra "Abrir" y lea el archivo elegido.
        const resultado = await window.veyro.abrirArchivo({ titulo: 'Restore backup', extension: 'json', descripcion: 'Veyro backup' });
        // Si el usuario canceló, terminamos.
        if (resultado.estado !== 'leido') return;
        // Convertimos el texto en datos.
        let respaldo = null;
        try {
            respaldo = JSON.parse(resultado.contenido);
        } catch (errorLectura) {
            return mostrarAviso('This file is not a valid backup.');
        }
        // Revisamos la copia. Si hay un problema, lo mostramos y terminamos.
        const problema = validarRespaldo(respaldo);
        if (problema !== '') return mostrarAviso(problema);
        // Guardamos la copia a la espera de la confirmación.
        respaldoPendiente = respaldo;
        // Armamos el resumen: fecha y cantidades.
        const datos = respaldo.datos;
        const cantidad = (nombre) => (datos[nombre] || []).length;
        const fecha = typeof respaldo.fecha === 'string' ? formatearFecha(respaldo.fecha.slice(0, 10)) : 'unknown date';
        textoResumen.textContent = 'Backup from ' + fecha + ': ' + cantidad('productos') + ' products, ' + cantidad('movimientos') +
            ' movements, ' + cantidad('proveedores') + ' suppliers and ' + cantidad('deudores') + ' debts.';
        // Mostramos el modal de confirmación.
        modalRestaurar.showModal();
    } catch (error) {
        console.error('No se pudo abrir la copia:', error);
        mostrarAviso('Could not open the file.');
    }
});

// Al presionar "Cancel", cerramos el modal y olvidamos la copia.
botonCancelarRestaurar.addEventListener('click', () => {
    respaldoPendiente = null;
    modalRestaurar.close();
});

// Al presionar "Restore", reemplazamos todos los datos por los de la copia.
botonAceptarRestaurar.addEventListener('click', async () => {
    // Si no hay copia pendiente, terminamos.
    if (!respaldoPendiente) return;
    // "try" intenta hacer algo. Si falla, salta a "catch".
    try {
        // Guardamos los datos de la copia. main.js conserva una copia automática de los datos anteriores.
        await window.veyro.guardarDatos(respaldoPendiente.datos);
        respaldoPendiente = null;
        modalRestaurar.close();
        mostrarAviso('Backup restored. Opening Home...');
        // Esperamos un momento para que se lea el aviso y volvemos al inicio.
        setTimeout(irAInicio, 1200);
    } catch (error) {
        console.error('No se pudo restaurar:', error);
        modalRestaurar.close();
        mostrarAviso('Could not restore the backup.');
    }
});

// ---------- 6. BORRAR TODOS LOS DATOS ----------

// Al presionar "Delete all data", abrimos el modal de advertencia.
botonBorrarTodo.addEventListener('click', () => {
    // Vaciamos el campo de confirmación y los errores. El botón de borrar empieza apagado.
    campoConfirmacion.value = '';
    ocultarError(errorBorrar);
    botonAceptarBorrar.disabled = true;
    // Mostramos el modal.
    modalBorrar.showModal();
    campoConfirmacion.focus();
});

// El botón de borrar solo se enciende si el usuario escribió exactamente DELETE.
campoConfirmacion.addEventListener('input', () => {
    botonAceptarBorrar.disabled = campoConfirmacion.value !== 'DELETE';
});

// "Back up first" crea una copia sin cerrar el modal.
botonRespaldoPrevio.addEventListener('click', crearRespaldo);

// Al presionar "Cancel", cerramos el modal.
botonCancelarBorrar.addEventListener('click', () => modalBorrar.close());

// Al presionar "Delete everything", borramos todos los datos.
botonAceptarBorrar.addEventListener('click', async () => {
    // Por seguridad, revisamos otra vez que se haya escrito DELETE.
    if (campoConfirmacion.value !== 'DELETE') return;
    // "try" intenta hacer algo. Si falla, salta a "catch".
    try {
        // Le pedimos a main.js que borre todo.
        await window.veyro.borrarTodo();
        modalBorrar.close();
        mostrarAviso('All data deleted. Opening Home...');
        // Esperamos un momento para que se lea el aviso y volvemos al inicio.
        setTimeout(irAInicio, 1200);
    } catch (error) {
        console.error('No se pudo borrar:', error);
        mostrarError(errorBorrar, 'Could not delete the data. Please try again.');
    }
});

// ---------- 7. INICIO ----------

// Esta función se ejecuta cuando la página termina de cargar.
async function iniciar() {
    // Si falta el puente de main.js, avisamos.
    if (!window.veyro) {
        mostrarAviso('Could not connect to the data file.');
        return;
    }
    // Llenamos la tarjeta del negocio.
    await llenarTarjetaNegocio();
}

// Ejecutamos la función de inicio.
iniciar();
