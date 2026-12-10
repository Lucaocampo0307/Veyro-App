// ============================================================
// INVENTARIO - Entregas A, B y C: categorías, productos, filtros, editar, eliminar y ajustar stock
// ============================================================

// ---------- 1. DATOS ----------

// "datos" guarda todo lo que viene del archivo. Empieza vacío.
let datos = null;

// Id del producto que se está editando. Si vale null, estamos creando un producto nuevo.
let idEnEdicion = null;

// Id del producto cuyo menú de tres puntos está abierto. Si vale null, no hay menú abierto.
let idProductoDelMenu = null;

// Temporizador del aviso. Sirve para que el aviso se esconda solo.
let temporizadorAviso = null;

// Colores para las categorías. Son variables de style.css.
const COLORES_CATEGORIA = [
    '--color-chart-1',
    '--color-chart-2',
    '--color-chart-3',
    '--color-chart-4',
    '--color-chart-5',
    '--color-chart-6'
];

// Colores posibles para el avatar (el cuadrito con la letra).
const COLORES_AVATAR = ['blue', 'teal', 'gray'];

// ---------- 2. ELEMENTOS DE LA PÁGINA ----------
// Buscamos cada elemento por su "id" y lo guardamos con un nombre fácil.

// Tabla y tarjetas de resumen.
const cuerpoTabla = document.getElementById('inventory-body');
const tarjetaProductos = document.getElementById('stat-products');
const tarjetaValor = document.getElementById('stat-value');
const tarjetaBajo = document.getElementById('stat-low');
const tarjetaSinStock = document.getElementById('stat-out');

// Filtro de categorías y botones de la parte de arriba.
const filtroCategoria = document.getElementById('filter-category');
const botonGestionarCategorias = document.getElementById('manage-categories-btn');
const botonProductoNuevo = document.getElementById('register-new-product');

// Buscador y botones de estado (All, Normal, Low Stock, No Stock).
const campoBusqueda = document.getElementById('filter-search');
const grupoEstado = document.querySelector('.type-filter');

// Botón "Adjust stock" y su modal (cuadrícula con todos los productos).
const botonAjustarStock = document.getElementById('adjust-stock-btn');
const modalAjuste = document.getElementById('adjust-dialog');
const formularioAjuste = document.getElementById('adjust-form');
const cuerpoAjuste = document.getElementById('adjust-body');
const errorAjuste = document.getElementById('adjust-error');
const contadorAjuste = document.getElementById('adjust-count');
const botonCancelarAjuste = document.getElementById('adjust-cancel');
const botonGuardarAjuste = document.getElementById('adjust-save');

// Menú de tres puntos de cada fila y aviso flotante.
const menuFila = document.getElementById('row-menu');
const botonEliminarProducto = document.getElementById('row-menu-delete');
const aviso = document.getElementById('toast');

// Modal de producto nuevo. Un "modal" es una ventana que aparece encima de la página.
const modalProducto = document.getElementById('product-dialog');
const formularioProducto = document.getElementById('product-form');
const campoNombre = document.getElementById('product-name');
const campoCategoria = document.getElementById('product-category');
const campoStock = document.getElementById('product-stock');
const campoMinimo = document.getElementById('product-min');
const campoCosto = document.getElementById('product-cost');
const campoPrecio = document.getElementById('product-price');
const avisoCategorias = document.getElementById('product-category-hint');
const errorProducto = document.getElementById('product-error');
const botonCancelarProducto = document.getElementById('product-cancel');
const botonGuardarProducto = document.getElementById('product-save');
const tituloModalProducto = document.getElementById('product-dialog-title');
const textoModalProducto = document.getElementById('product-dialog-text');

// Modal para gestionar categorías.
const modalCategorias = document.getElementById('categories-dialog');
const formularioCategoria = document.getElementById('category-form');
const campoNombreCategoria = document.getElementById('category-name');
const errorCategoria = document.getElementById('category-error');
const listaCategorias = document.getElementById('category-list');
const botonCerrarCategorias = document.getElementById('categories-close');

// Modal de confirmación (pregunta "¿Seguro?").
const modalConfirmar = document.getElementById('confirm-dialog');
const textoConfirmar = document.getElementById('confirm-message');

// ---------- 3. FUNCIONES AUXILIARES ----------

// Cambia los símbolos peligrosos del texto. Así un nombre con "<" no rompe la página.
function escaparHtml(texto) {
    // Convertimos lo recibido a texto.
    return String(texto)
        // Cambiamos cada símbolo especial por su versión segura.
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Quita espacios sobrantes al principio, al final y en el medio.
function limpiarTexto(texto) {
    // "\s+" significa: uno o más espacios seguidos. Los cambiamos por un solo espacio.
    return texto.trim().replace(/\s+/g, ' ');
}

// Convierte un número en dinero: 3200 queda "$ 3.200". Con centavos: "$ 1.250,50".
function formatearDinero(numero) {
    // Si el número no tiene centavos, no mostramos decimales.
    const decimales = Number.isInteger(numero) ? 0 : 2;
    // "es-AR" usa punto para los miles y coma para los decimales.
    const texto = numero.toLocaleString('es-AR', {
        minimumFractionDigits: decimales,
        maximumFractionDigits: decimales
    });
    // Agregamos el símbolo de pesos adelante.
    return '$ ' + texto;
}

// Revisa si un texto es un número válido: no vacío, no negativo y, si hace falta, entero.
function esNumeroValido(texto, soloEnteros) {
    // Un campo vacío no es válido.
    if (texto.trim() === '') return false;
    // Convertimos el texto en número.
    const numero = Number(texto);
    // Debe ser un número real y no negativo.
    if (!Number.isFinite(numero) || numero < 0) return false;
    // Si pedimos enteros, no se aceptan decimales.
    if (soloEnteros && !Number.isInteger(numero)) return false;
    // Pasó todas las pruebas.
    return true;
}

// Devuelve un id nuevo: el id más grande de la lista más 1.
function siguienteId(lista) {
    // Sacamos todos los ids. Si la lista está vacía, empezamos desde 0.
    const ids = lista.map((elemento) => elemento.id);
    // El nuevo id es el mayor más uno.
    return Math.max(0, ...ids) + 1;
}

// Dice cómo está el stock de un producto: "out" (sin stock), "low" (bajo) o "ok" (normal).
function calcularEstado(producto) {
    // Stock 0: sin stock.
    if (producto.stock === 0) return 'out';
    // Stock menor que el mínimo: bajo.
    if (producto.stock < producto.minimo) return 'low';
    // En cualquier otro caso: normal.
    return 'ok';
}

// Busca una categoría por su id. Devuelve undefined si no existe.
function buscarCategoria(id) {
    return datos.categorias.find((categoria) => categoria.id === id);
}

// Busca un producto por su id. Devuelve undefined si no existe.
function buscarProducto(id) {
    return datos.productos.find((producto) => producto.id === id);
}

// Revisa si ya existe un producto con ese nombre (sin distinguir mayúsculas).
// "ignorarId" evita comparar un producto consigo mismo cuando lo editamos.
function existeProducto(nombre, ignorarId) {
    // "some" responde sí o no: ¿algún producto cumple la condición?
    return datos.productos.some((producto) =>
        producto.id !== ignorarId && producto.nombre.toLowerCase() === nombre.toLowerCase());
}

// Quita tildes y mayúsculas para comparar textos. "Ácido" y "acido" quedan iguales.
function normalizarParaBuscar(texto) {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Dice qué botón de estado eligió el usuario: "all", "ok", "low" o "out".
function leerEstadoElegido() {
    // Buscamos el botón de estado que está marcado.
    const elegido = document.querySelector('input[name="product-stock"]:checked');
    // Tabla que traduce el valor de cada botón al estado que usamos en el código.
    const equivalencias = { 'all': 'all', 'normal': 'ok', 'low-stock': 'low', 'no-stock': 'out' };
    // Si no hay ninguno marcado, mostramos todos.
    return elegido ? equivalencias[elegido.value] : 'all';
}

// Devuelve solo los productos que cumplen los filtros de la pantalla.
function filtrarProductos() {
    // Texto del buscador, limpio y sin tildes.
    const busqueda = normalizarParaBuscar(limpiarTexto(campoBusqueda.value));
    // Categoría elegida: "all" (todas), "none" (sin categoría) o el id de una categoría.
    const categoriaElegida = filtroCategoria.value;
    // Estado elegido: "all", "ok", "low" o "out".
    const estadoElegido = leerEstadoElegido();
    // "filter" se queda solo con los productos que devuelven true.
    return datos.productos.filter((producto) => {
        // El buscador revisa el nombre y el código juntos.
        const textoProducto = normalizarParaBuscar(producto.nombre + ' ' + producto.codigo);
        // Si el texto buscado no aparece, el producto no se muestra.
        if (!textoProducto.includes(busqueda)) return false;
        // Si se eligió "No category", solo pasan los productos sin categoría.
        if (categoriaElegida === 'none' && producto.categoriaId !== null) return false;
        // Si se eligió una categoría, solo pasan los productos de esa categoría.
        if (categoriaElegida !== 'all' && categoriaElegida !== 'none' && producto.categoriaId !== Number(categoriaElegida)) return false;
        // Si se eligió un estado, solo pasan los productos con ese estado.
        if (estadoElegido !== 'all' && calcularEstado(producto) !== estadoElegido) return false;
        // El producto pasó todos los filtros.
        return true;
    });
}

// Revisa si ya existe una categoría con ese nombre. "ignorarId" evita compararla consigo misma.
function existeCategoria(nombre, ignorarId) {
    return datos.categorias.some((categoria) =>
        categoria.id !== ignorarId && categoria.nombre.toLowerCase() === nombre.toLowerCase());
}

// Crea el código de un producto: dos letras del nombre y un número (YE-001, YE-002...).
function generarCodigo(nombre) {
    // Quitamos las tildes: "Ácido" pasa a "Acido".
    const sinTildes = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Dejamos solo las letras y las pasamos a mayúscula.
    const letras = sinTildes.replace(/[^a-zA-Z]/g, '').toUpperCase();
    // Tomamos las dos primeras letras. Si faltan, completamos con "X".
    const prefijo = (letras + 'XX').slice(0, 2);
    // Buscamos cuántos códigos se usaron antes con ese prefijo.
    const usados = datos.contadoresCodigo[prefijo] || 0;
    // El número nuevo es uno más.
    const numero = usados + 1;
    // Guardamos el número usado. Así un código nunca se repite, ni siquiera si borras productos.
    datos.contadoresCodigo[prefijo] = numero;
    // Armamos el código. "padStart" agrega ceros: 1 pasa a "001".
    return prefijo + '-' + String(numero).padStart(3, '0');
}

// Muestra un mensaje de error rojo dentro de un modal.
function mostrarError(elemento, texto) {
    // Escribimos el texto.
    elemento.textContent = texto;
    // Hacemos visible el elemento.
    elemento.hidden = false;
}

// Oculta el mensaje de error.
function ocultarError(elemento) {
    // Borramos el texto.
    elemento.textContent = '';
    // Escondemos el elemento.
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

// ---------- 4. GUARDAR Y RECARGAR ----------

// Guarda "datos" en el archivo. Devuelve true si salió bien y false si falló.
async function guardar() {
    // "try" intenta hacer algo. Si falla, salta a "catch".
    try {
        // Enviamos todos los datos a main.js. "await" espera a que termine.
        await window.veyro.guardarDatos(datos);
        // Todo salió bien.
        return true;
    } catch (error) {
        // Mostramos el error en la consola para poder revisarlo.
        console.error('No se pudo guardar:', error);
        // Volvemos a leer el archivo para deshacer el cambio que falló.
        await cargarDatos();
        // Dibujamos de nuevo para que la pantalla muestre los datos correctos.
        dibujarTodo();
        // Avisamos que falló.
        return false;
    }
}

// Lee el archivo y prepara "datos".
async function cargarDatos() {
    // Pedimos los datos a main.js.
    datos = await window.veyro.leerDatos();
    // Si falta alguna lista, la creamos vacía.
    datos.categorias = datos.categorias || [];
    datos.productos = datos.productos || [];
    datos.contadoresCodigo = datos.contadoresCodigo || {};
}

// ---------- 5. DIBUJAR LA PANTALLA ----------

// Dibuja la tabla de productos. Muestra solo los que cumplen los filtros.
function dibujarTabla() {
    // Cerramos el menú de tres puntos, porque las filas van a cambiar.
    cerrarMenuFila();
    // Si no hay productos, mostramos un mensaje y terminamos.
    if (datos.productos.length === 0) {
        // "colspan=7" hace que la celda ocupe las 7 columnas.
        cuerpoTabla.innerHTML = '<tr><td colspan="7" class="inventory-empty">No products yet</td></tr>';
        return;
    }
    // Pedimos los productos que cumplen los filtros.
    const visibles = filtrarProductos();
    // Si ninguno cumple los filtros, mostramos otro mensaje.
    if (visibles.length === 0) {
        cuerpoTabla.innerHTML = '<tr><td colspan="7" class="inventory-empty">No products match your filters</td></tr>';
        return;
    }
    // Ordenamos por nombre, de la A a la Z. "visibles" ya es una lista nueva, no toca los datos.
    const ordenados = visibles.sort((a, b) =>
        a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
    // Convertimos cada producto en una fila de la tabla y las unimos.
    cuerpoTabla.innerHTML = ordenados.map(crearFila).join('');
}

// Crea el HTML de una fila para un producto.
function crearFila(producto) {
    // Calculamos el estado: "out", "low" u "ok".
    const estado = calcularEstado(producto);
    // Texto que muestra la etiqueta de estado.
    const textoEstado = { out: 'No stock', low: 'Low stock', ok: 'Normal' }[estado];
    // Elegimos el color del avatar según el id del producto.
    const colorAvatar = COLORES_AVATAR[producto.id % COLORES_AVATAR.length];
    // La letra del avatar es la primera letra del nombre.
    const letra = escaparHtml(producto.nombre.charAt(0).toUpperCase());
    // Buscamos la categoría del producto.
    const categoria = buscarCategoria(producto.categoriaId);
    // Si tiene categoría, mostramos un punto de color y su nombre. Si no, "No category".
    const textoCategoria = categoria
        ? '<span class="category-dot" style="--dot-color: var(' + categoria.color + ')"></span>' + escaparHtml(categoria.nombre)
        : 'No category';
    // La barra se llena al 100 % cuando el stock es el doble del mínimo.
    let relleno = producto.minimo > 0 ? (producto.stock / (producto.minimo * 2)) * 100 : (producto.stock > 0 ? 100 : 0);
    // La barra nunca pasa del 100 %. Redondeamos el número.
    relleno = Math.round(Math.min(100, relleno));
    // Armamos la fila. Cada ${...} se reemplaza por su valor.
    return `
        <tr class="inventory-row inventory-row--${estado}" data-id="${producto.id}" data-status="${estado}">
            <td>
                <div class="product">
                    <span class="product__avatar product__avatar--${colorAvatar}">${letra}</span>
                    <div class="product__info">
                        <p class="product__name">${escaparHtml(producto.nombre)}</p>
                        <p class="product__code">Code ${escaparHtml(producto.codigo)}</p>
                    </div>
                </div>
            </td>
            <td class="inventory-row__category">${textoCategoria}</td>
            <td>
                <div class="stock">
                    <span class="stock__amount">${producto.stock}</span>
                    <span class="stock-bar"><span class="stock-bar__fill" style="--fill: ${relleno}%"></span></span>
                    <span class="stock__min">min. ${producto.minimo}</span>
                </div>
            </td>
            <td class="inventory-row__cost">${formatearDinero(producto.costo)}</td>
            <td class="inventory-row__price">${formatearDinero(producto.precio)}</td>
            <td><span class="status-chip">${textoEstado}</span></td>
            <td>
                <div class="inventory-row__actions">
                    <button type="button" class="icon-button" data-action="edit" aria-label="Edit product">
                        <span class="material-symbols-outlined">edit</span>
                    </button>
                    <button type="button" class="icon-button" data-action="more" aria-label="More options">
                        <span class="material-symbols-outlined">more_horiz</span>
                    </button>
                </div>
            </td>
        </tr>`;
}

// Dibuja las 4 tarjetas de resumen de arriba.
function dibujarTarjetas() {
    // Cantidad total de productos.
    tarjetaProductos.textContent = datos.productos.length;
    // Valor del stock: suma de costo × stock de cada producto.
    const valor = datos.productos.reduce((suma, producto) => suma + producto.costo * producto.stock, 0);
    // Mostramos el valor como dinero. Redondeamos para evitar errores de decimales.
    tarjetaValor.textContent = formatearDinero(Math.round(valor * 100) / 100);
    // Cantidad de productos con stock bajo.
    tarjetaBajo.textContent = datos.productos.filter((p) => calcularEstado(p) === 'low').length;
    // Cantidad de productos sin stock.
    tarjetaSinStock.textContent = datos.productos.filter((p) => calcularEstado(p) === 'out').length;
}

// Dibuja las listas desplegables de categorías (la del filtro y la del modal de producto).
function dibujarSelectoresDeCategorias() {
    // Guardamos lo que estaba elegido en el filtro, para no perderlo.
    const elegidoEnFiltro = filtroCategoria.value;
    // Armamos las opciones: una por cada categoría.
    const opciones = datos.categorias
        .map((c) => `<option value="${c.id}">${escaparHtml(c.nombre)}</option>`)
        .join('');
    // Filtro: "Categories" (todas), las categorías y "No category".
    filtroCategoria.innerHTML = '<option value="all">Categories</option>' + opciones + '<option value="none">No category</option>';
    // Volvemos a elegir lo que estaba. Si ya no existe, queda "Categories".
    filtroCategoria.value = elegidoEnFiltro;
    // Si el valor ya no existe, el select queda vacío. Entonces elegimos "all".
    if (filtroCategoria.value === '') filtroCategoria.value = 'all';
    // Modal de producto: primero "No category" y luego las categorías.
    campoCategoria.innerHTML = '<option value="">No category</option>' + opciones;
}

// Dibuja la lista dentro del modal de categorías.
function dibujarListaCategorias() {
    // Si no hay categorías, mostramos un mensaje.
    if (datos.categorias.length === 0) {
        listaCategorias.innerHTML = '<li class="category-list__empty">No categories yet</li>';
        return;
    }
    // Una fila por categoría: punto de color, nombre editable, cantidad de productos y botón borrar.
    listaCategorias.innerHTML = datos.categorias.map((categoria) => {
        // Contamos los productos que usan esta categoría.
        const cantidad = datos.productos.filter((p) => p.categoriaId === categoria.id).length;
        // Armamos la fila.
        return `
            <li class="category-list__item">
                <span class="category-dot" style="--dot-color: var(${categoria.color})"></span>
                <input type="text" class="category-list__name" value="${escaparHtml(categoria.nombre)}"
                    data-id="${categoria.id}" maxlength="40" aria-label="Category name" />
                <span class="category-list__count">${cantidad}</span>
                <button type="button" class="icon-button" data-delete="${categoria.id}" aria-label="Delete category">
                    <span class="material-symbols-outlined">delete</span>
                </button>
            </li>`;
    }).join('');
}

// Dibuja todo de una vez. La usamos después de cada cambio.
function dibujarTodo() {
    dibujarSelectoresDeCategorias();
    dibujarListaCategorias();
    dibujarTabla();
    dibujarTarjetas();
}

// ---------- 6. MODAL DE CONFIRMACIÓN ----------

// Muestra una pregunta y espera la respuesta. Devuelve true (Delete) o false (Cancel).
function pedirConfirmacion(mensaje) {
    // Una "Promise" es una promesa: la respuesta llega más tarde, cuando el usuario elige.
    return new Promise((resolver) => {
        // Escribimos la pregunta en el modal.
        textoConfirmar.textContent = mensaje;
        // Si el usuario cierra con la tecla Esc, la respuesta será "no".
        modalConfirmar.returnValue = 'no';
        // Cuando el modal se cierre, entregamos la respuesta. "once" lo hace una sola vez.
        modalConfirmar.addEventListener('close', () => {
            // La respuesta es true solo si se presionó el botón con valor "yes".
            resolver(modalConfirmar.returnValue === 'yes');
        }, { once: true });
        // Mostramos el modal.
        modalConfirmar.showModal();
    });
}

// ---------- 7. PRODUCTO NUEVO Y EDITAR ----------

// Abre el modal de producto. Si recibe un producto, lo edita. Si recibe null, crea uno nuevo.
function abrirModalProducto(producto) {
    // Guardamos el id del producto que se edita. Si es nuevo, guardamos null.
    idEnEdicion = producto ? producto.id : null;
    // Vaciamos todos los campos.
    formularioProducto.reset();
    // Borramos errores viejos.
    ocultarError(errorProducto);
    // Si no hay categorías, mostramos un aviso para crearlas.
    avisoCategorias.hidden = datos.categorias.length > 0;
    // Si estamos editando, llenamos los campos con los datos del producto.
    if (producto) {
        tituloModalProducto.textContent = 'Edit product';
        textoModalProducto.textContent = 'Code ' + producto.codigo + '. The code cannot be changed.';
        botonGuardarProducto.textContent = 'Save changes';
        campoNombre.value = producto.nombre;
        // Si no tiene categoría, el valor del campo es "" (No category).
        campoCategoria.value = producto.categoriaId === null ? '' : String(producto.categoriaId);
        campoStock.value = producto.stock;
        campoMinimo.value = producto.minimo;
        campoCosto.value = producto.costo;
        campoPrecio.value = producto.precio;
    } else {
        // Si el producto es nuevo, dejamos los textos de "producto nuevo".
        tituloModalProducto.textContent = 'New product';
        textoModalProducto.textContent = 'The code is created automatically.';
        botonGuardarProducto.textContent = 'Save product';
    }
    // Mostramos el modal.
    modalProducto.showModal();
    // Ponemos el cursor en el campo del nombre.
    campoNombre.focus();
}

// Al presionar "New product", abrimos el modal vacío.
botonProductoNuevo.addEventListener('click', () => abrirModalProducto(null));

// Al presionar "Cancel", cerramos el modal sin guardar.
botonCancelarProducto.addEventListener('click', () => modalProducto.close());

// Al enviar el formulario, validamos y guardamos el producto.
formularioProducto.addEventListener('submit', async (evento) => {
    // Evitamos que la página se recargue.
    evento.preventDefault();
    // Leemos el nombre y lo limpiamos.
    const nombre = limpiarTexto(campoNombre.value);
    // Revisamos el nombre. Al editar, ignoramos al producto mismo.
    if (nombre === '') return mostrarError(errorProducto, 'Write a product name.');
    if (existeProducto(nombre, idEnEdicion)) return mostrarError(errorProducto, 'There is already a product with that name.');
    // Revisamos los números. Stock y mínimo deben ser enteros.
    if (!esNumeroValido(campoStock.value, true)) return mostrarError(errorProducto, 'Stock must be a whole number, 0 or more.');
    if (!esNumeroValido(campoMinimo.value, true)) return mostrarError(errorProducto, 'Minimum stock must be a whole number, 0 or more.');
    // Costo y precio pueden tener centavos.
    if (!esNumeroValido(campoCosto.value, false)) return mostrarError(errorProducto, 'Cost must be a number, 0 or more.');
    if (!esNumeroValido(campoPrecio.value, false)) return mostrarError(errorProducto, 'Price must be a number, 0 or more.');
    // Si no eligió categoría, el valor es "" y usamos null (sin categoría).
    const categoriaId = campoCategoria.value === '' ? null : Number(campoCategoria.value);
    // Leemos los números. Redondeamos costo y precio a 2 decimales.
    const stock = Number(campoStock.value);
    const minimo = Number(campoMinimo.value);
    const costo = Math.round(Number(campoCosto.value) * 100) / 100;
    const precio = Math.round(Number(campoPrecio.value) * 100) / 100;
    // Si idEnEdicion es null, creamos un producto. Si no, cambiamos el producto existente.
    if (idEnEdicion === null) {
        // Armamos el producto nuevo y lo agregamos a la lista.
        datos.productos.push({
            id: siguienteId(datos.productos),
            nombre: nombre,
            codigo: generarCodigo(nombre),
            categoriaId: categoriaId,
            stock: stock,
            minimo: minimo,
            costo: costo,
            precio: precio
        });
    } else {
        // Buscamos el producto que se está editando.
        const producto = buscarProducto(idEnEdicion);
        // Si ya no existe, avisamos y terminamos.
        if (!producto) return mostrarError(errorProducto, 'That product no longer exists.');
        // Cambiamos sus datos. El código no cambia nunca.
        producto.nombre = nombre;
        producto.categoriaId = categoriaId;
        producto.stock = stock;
        producto.minimo = minimo;
        producto.costo = costo;
        producto.precio = precio;
    }
    // Guardamos en el archivo.
    const salioBien = await guardar();
    // Si falló, avisamos y dejamos el modal abierto.
    if (!salioBien) return mostrarError(errorProducto, 'Could not save. Please try again.');
    // Cerramos el modal y dibujamos todo de nuevo.
    modalProducto.close();
    dibujarTodo();
});

// ---------- 8. GESTIONAR CATEGORÍAS ----------

// Al presionar "Manage categories", abrimos el modal.
botonGestionarCategorias.addEventListener('click', () => {
    // Vaciamos el campo y los errores.
    formularioCategoria.reset();
    ocultarError(errorCategoria);
    // Dibujamos la lista actualizada.
    dibujarListaCategorias();
    // Mostramos el modal.
    modalCategorias.showModal();
    // Ponemos el cursor en el campo de nombre.
    campoNombreCategoria.focus();
});

// Al presionar "Close", cerramos el modal.
botonCerrarCategorias.addEventListener('click', () => modalCategorias.close());

// Agregar una categoría nueva.
formularioCategoria.addEventListener('submit', async (evento) => {
    // Evitamos que la página se recargue.
    evento.preventDefault();
    // Leemos el nombre y lo limpiamos.
    const nombre = limpiarTexto(campoNombreCategoria.value);
    // Revisamos el nombre.
    if (nombre === '') return mostrarError(errorCategoria, 'Write a category name.');
    if (existeCategoria(nombre, null)) return mostrarError(errorCategoria, 'That category already exists.');
    // Creamos la categoría con un id nuevo.
    const id = siguienteId(datos.categorias);
    // El color sale de la lista de colores, uno tras otro.
    const color = COLORES_CATEGORIA[(id - 1) % COLORES_CATEGORIA.length];
    // La agregamos a la lista.
    datos.categorias.push({ id: id, nombre: nombre, color: color });
    // Guardamos en el archivo.
    if (!(await guardar())) return mostrarError(errorCategoria, 'Could not save. Please try again.');
    // Limpiamos el campo y los errores.
    formularioCategoria.reset();
    ocultarError(errorCategoria);
    // Dibujamos todo de nuevo.
    dibujarTodo();
    // Dejamos el cursor listo para escribir otra categoría.
    campoNombreCategoria.focus();
});

// Cambiar el nombre de una categoría. El evento "change" ocurre al terminar de escribir.
listaCategorias.addEventListener('change', async (evento) => {
    // Tomamos el campo que cambió.
    const campo = evento.target;
    // Si no es un campo de nombre de categoría, no hacemos nada.
    if (!campo.matches('input[data-id]')) return;
    // Leemos el id de la categoría y el nombre nuevo.
    const id = Number(campo.dataset.id);
    const nombre = limpiarTexto(campo.value);
    // Si el nombre está vacío o repetido, avisamos y volvemos al nombre anterior.
    if (nombre === '' || existeCategoria(nombre, id)) {
        mostrarError(errorCategoria, nombre === '' ? 'The name cannot be empty.' : 'That category already exists.');
        dibujarListaCategorias();
        return;
    }
    // Cambiamos el nombre. Los productos se actualizan solos porque guardan el id, no el nombre.
    buscarCategoria(id).nombre = nombre;
    // Guardamos en el archivo.
    if (!(await guardar())) return mostrarError(errorCategoria, 'Could not save. Please try again.');
    // Borramos errores y dibujamos todo de nuevo.
    ocultarError(errorCategoria);
    dibujarTodo();
});

// Borrar una categoría. Escuchamos los clics en toda la lista.
listaCategorias.addEventListener('click', async (evento) => {
    // Buscamos si el clic fue sobre un botón de borrar.
    const boton = evento.target.closest('button[data-delete]');
    // Si no fue sobre un botón de borrar, no hacemos nada.
    if (!boton) return;
    // Leemos el id y buscamos la categoría.
    const id = Number(boton.dataset.delete);
    const categoria = buscarCategoria(id);
    // Contamos los productos que usan esta categoría.
    const cantidad = datos.productos.filter((p) => p.categoriaId === id).length;
    // Armamos la pregunta.
    let mensaje = 'Delete the category "' + categoria.nombre + '"?';
    // Si hay productos, avisamos qué les pasará.
    if (cantidad > 0) {
        mensaje += ' ' + cantidad + (cantidad === 1 ? ' product' : ' products') + ' will change to "No category".';
    }
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion(mensaje);
    // Si dijo que no, terminamos.
    if (!acepto) return;
    // Los productos de esta categoría pasan a "sin categoría" (null).
    datos.productos.forEach((p) => {
        if (p.categoriaId === id) p.categoriaId = null;
    });
    // Quitamos la categoría de la lista.
    datos.categorias = datos.categorias.filter((c) => c.id !== id);
    // Guardamos en el archivo.
    if (!(await guardar())) return mostrarError(errorCategoria, 'Could not save. Please try again.');
    // Borramos errores y dibujamos todo de nuevo.
    ocultarError(errorCategoria);
    dibujarTodo();
});

// ---------- 9. FILTROS ----------

// Cada vez que el usuario escribe en el buscador, dibujamos la tabla de nuevo.
campoBusqueda.addEventListener('input', dibujarTabla);
// Cada vez que cambia la categoría elegida, dibujamos la tabla de nuevo.
filtroCategoria.addEventListener('change', dibujarTabla);
// Cada vez que cambia el botón de estado elegido, dibujamos la tabla de nuevo.
grupoEstado.addEventListener('change', dibujarTabla);

// ---------- 10. BOTONES DE CADA FILA ----------

// Abre el menú de tres puntos debajo del botón que se presionó.
function abrirMenuFila(boton, id) {
    // Si el menú ya estaba abierto para este producto, lo cerramos.
    if (!menuFila.hidden && idProductoDelMenu === id) {
        cerrarMenuFila();
        return;
    }
    // Guardamos el producto del menú.
    idProductoDelMenu = id;
    // Hacemos visible el menú. Primero visible, para poder medir su ancho.
    menuFila.hidden = false;
    // Medimos dónde está el botón en la pantalla.
    const caja = boton.getBoundingClientRect();
    // Ponemos el menú justo debajo del botón.
    menuFila.style.top = (caja.bottom + 4) + 'px';
    // Alineamos el borde derecho del menú con el borde derecho del botón.
    menuFila.style.left = (caja.right - menuFila.offsetWidth) + 'px';
}

// Cierra el menú de tres puntos.
function cerrarMenuFila() {
    // Escondemos el menú.
    menuFila.hidden = true;
    // Olvidamos el producto del menú.
    idProductoDelMenu = null;
}

// Escuchamos los clics en toda la tabla.
cuerpoTabla.addEventListener('click', (evento) => {
    // Buscamos si el clic fue sobre un botón de la fila (lápiz o tres puntos).
    const boton = evento.target.closest('button[data-action]');
    // Si no fue sobre un botón, no hacemos nada.
    if (!boton) return;
    // Buscamos la fila y leemos el id del producto.
    const id = Number(boton.closest('tr').dataset.id);
    // Lápiz: abrimos el modal para editar el producto.
    if (boton.dataset.action === 'edit') {
        cerrarMenuFila();
        abrirModalProducto(buscarProducto(id));
    }
    // Tres puntos: abrimos el menú.
    if (boton.dataset.action === 'more') {
        abrirMenuFila(boton, id);
    }
});

// Cerramos el menú si el usuario hace clic en cualquier otro lugar.
document.addEventListener('click', (evento) => {
    // Si el clic fue dentro del menú o sobre un botón de tres puntos, no hacemos nada.
    if (evento.target.closest('#row-menu') || evento.target.closest('button[data-action="more"]')) return;
    cerrarMenuFila();
});

// Cerramos el menú con la tecla Esc.
document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') cerrarMenuFila();
});

// Cerramos el menú si la tabla se desplaza hacia arriba o abajo.
document.getElementById('inventory-table-wrapper').addEventListener('scroll', cerrarMenuFila);

// Al presionar "Delete product" en el menú, preguntamos y borramos.
botonEliminarProducto.addEventListener('click', async () => {
    // Guardamos el id antes de cerrar el menú, porque cerrarlo borra ese dato.
    const id = idProductoDelMenu;
    // Cerramos el menú.
    cerrarMenuFila();
    // Buscamos el producto. Si no existe, terminamos.
    const producto = buscarProducto(id);
    if (!producto) return;
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion('Delete the product "' + producto.nombre + '"? This cannot be undone.');
    // Si dijo que no, terminamos.
    if (!acepto) return;
    // Quitamos el producto de la lista.
    datos.productos = datos.productos.filter((p) => p.id !== id);
    // Guardamos en el archivo. Si falla, avisamos.
    if (!(await guardar())) return mostrarAviso('Could not save. Please try again.');
    // Dibujamos todo de nuevo.
    dibujarTodo();
});

// ---------- 11. AJUSTAR STOCK ----------

// Dibuja la cuadrícula del modal: una fila por producto, con el stock en un campo editable.
function dibujarAjuste() {
    // Si no hay productos, mostramos un mensaje.
    if (datos.productos.length === 0) {
        cuerpoAjuste.innerHTML = '<tr><td colspan="4" class="inventory-empty">No products yet</td></tr>';
        return;
    }
    // Ordenamos por nombre, de la A a la Z. Copiamos la lista para no cambiar el orden de los datos.
    const ordenados = [...datos.productos].sort((a, b) =>
        a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
    // Una fila por producto.
    cuerpoAjuste.innerHTML = ordenados.map((producto) => {
        // Buscamos la categoría para mostrar su nombre.
        const categoria = buscarCategoria(producto.categoriaId);
        // "data-original" guarda el stock inicial, para saber después si cambió.
        return `
            <tr data-id="${producto.id}">
                <td class="adjust-table__code">${escaparHtml(producto.codigo)}</td>
                <td class="adjust-table__name">${escaparHtml(producto.nombre)}</td>
                <td>${categoria ? escaparHtml(categoria.nombre) : 'No category'}</td>
                <td>
                    <input type="number" min="0" step="1" required value="${producto.stock}"
                        data-id="${producto.id}" data-original="${producto.stock}"
                        aria-label="Current stock of ${escaparHtml(producto.nombre)}" />
                </td>
            </tr>`;
    }).join('');
}

// Revisa qué campos cambiaron. Pinta esas filas, cuenta los cambios y activa o apaga "Save all".
function actualizarCambios() {
    // Contador de campos cambiados.
    let cambios = 0;
    // Revisamos cada campo de stock de la cuadrícula.
    cuerpoAjuste.querySelectorAll('input').forEach((campo) => {
        // Cambió si está vacío o si su número es distinto al original.
        const cambio = campo.value.trim() === '' || Number(campo.value) !== Number(campo.dataset.original);
        // Pintamos la fila si cambió. "toggle" agrega o quita la clase según el valor.
        campo.closest('tr').classList.toggle('is-changed', cambio);
        // Sumamos al contador.
        if (cambio) cambios++;
    });
    // Escribimos el texto del contador. Cuidamos el plural.
    contadorAjuste.textContent = cambios === 0 ? 'No changes' : cambios + (cambios === 1 ? ' change' : ' changes');
    // El botón "Save all" solo funciona si hay cambios.
    botonGuardarAjuste.disabled = cambios === 0;
}

// Al presionar "Adjust stock", abrimos el modal.
botonAjustarStock.addEventListener('click', () => {
    // Borramos errores viejos.
    ocultarError(errorAjuste);
    // Dibujamos la cuadrícula con los datos actuales.
    dibujarAjuste();
    // Dejamos el contador en cero.
    actualizarCambios();
    // Mostramos el modal.
    modalAjuste.showModal();
});

// Cada vez que el usuario escribe en un campo, revisamos los cambios.
cuerpoAjuste.addEventListener('input', actualizarCambios);

// Con la tecla Enter pasamos al campo de abajo, en lugar de guardar todo por accidente.
cuerpoAjuste.addEventListener('keydown', (evento) => {
    // Si no fue Enter, no hacemos nada.
    if (evento.key !== 'Enter') return;
    // Evitamos que el formulario se envíe.
    evento.preventDefault();
    // Hacemos una lista con todos los campos y buscamos cuál es el actual.
    const campos = [...cuerpoAjuste.querySelectorAll('input')];
    const siguiente = campos[campos.indexOf(evento.target) + 1];
    // Si hay un campo siguiente, ponemos el cursor ahí y seleccionamos su número.
    if (siguiente) {
        siguiente.focus();
        siguiente.select();
    }
});

// Al presionar "Cancel", cerramos el modal sin guardar nada.
botonCancelarAjuste.addEventListener('click', () => modalAjuste.close());

// Al presionar "Save all", revisamos todos los campos y guardamos los cambios.
formularioAjuste.addEventListener('submit', async (evento) => {
    // Evitamos que la página se recargue.
    evento.preventDefault();
    // Lista de los cambios que vamos a aplicar: cada uno tiene el producto y su stock nuevo.
    const cambios = [];
    // Revisamos cada campo de la cuadrícula.
    for (const campo of cuerpoAjuste.querySelectorAll('input')) {
        // Si el campo no cambió, pasamos al siguiente.
        if (campo.value.trim() !== '' && Number(campo.value) === Number(campo.dataset.original)) continue;
        // Buscamos el producto de este campo.
        const producto = buscarProducto(Number(campo.dataset.id));
        // Si el producto ya no existe, pasamos al siguiente.
        if (!producto) continue;
        // El stock debe ser un número entero de 0 o más.
        if (!esNumeroValido(campo.value, true)) {
            // Avisamos cuál producto tiene el error y ponemos el cursor ahí.
            mostrarError(errorAjuste, 'Stock of "' + producto.nombre + '" must be a whole number, 0 or more.');
            campo.focus();
            return;
        }
        // Anotamos el cambio.
        cambios.push({ producto: producto, stock: Number(campo.value) });
    }
    // Si no hay cambios, no hay nada que guardar.
    if (cambios.length === 0) return;
    // Aplicamos todos los cambios.
    cambios.forEach((cambio) => { cambio.producto.stock = cambio.stock; });
    // Guardamos en el archivo.
    if (!(await guardar())) {
        // Si falló, guardar() ya deshizo los cambios. Mostramos la cuadrícula con los datos reales.
        dibujarAjuste();
        actualizarCambios();
        return mostrarError(errorAjuste, 'Could not save. Please try again.');
    }
    // Cerramos el modal y dibujamos todo de nuevo.
    modalAjuste.close();
    dibujarTodo();
});

// ---------- 12. INICIO ----------

// Esta función se ejecuta cuando la página termina de cargar.
async function iniciar() {
    // Si falta el puente de main.js, avisamos en la tabla.
    if (!window.veyro) {
        cuerpoTabla.innerHTML = '<tr><td colspan="7" class="inventory-empty">Could not connect to the data file.</td></tr>';
        return;
    }
    // Leemos los datos guardados.
    await cargarDatos();
    // Dibujamos la pantalla.
    dibujarTodo();
}

// Ejecutamos la función de inicio.
iniciar();
