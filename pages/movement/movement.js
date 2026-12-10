// ============================================================
// MOVIMIENTOS - Entregas A y B: categorías, movimientos, tabla, tarjetas, filtros, editar, eliminar y exportar
// ============================================================

// ---------- 1. DATOS ----------

// "datos" guarda todo lo que viene del archivo. Empieza vacío.
let datos = null;

// Id del movimiento que se está editando. Si vale null, estamos creando un movimiento nuevo.
let idEnEdicion = null;

// Id del movimiento cuyo menú de tres puntos está abierto. Si vale null, no hay menú abierto.
let idMovimientoDelMenu = null;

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

// Medios de pago. A la izquierda va el valor interno y a la derecha el texto que ve el usuario.
const MEDIOS_DE_PAGO = {
    cash: 'Cash',
    transfer: 'Transfer',
    card: 'Card'
};

// ---------- 2. ELEMENTOS DE LA PÁGINA ----------
// Buscamos cada elemento por su "id" y lo guardamos con un nombre fácil.

// Tabla de movimientos.
const cuerpoTabla = document.getElementById('movements-body');

// Tarjetas de resumen (ingresos, egresos y balance del mes).
const tituloIngresos = document.getElementById('stat-income-title');
const tituloEgresos = document.getElementById('stat-expense-title');
const tituloBalance = document.getElementById('stat-balance-title');
const tarjetaIngresos = document.getElementById('stat-income');
const tarjetaEgresos = document.getElementById('stat-expense');
const tarjetaBalance = document.getElementById('stat-balance');

// Filtros de la barra de arriba.
const grupoTipo = document.querySelector('.type-filter');
const campoBusqueda = document.getElementById('filter-search');
const filtroCategoria = document.getElementById('filter-category');
const filtroMedioPago = document.getElementById('filter-payment-method');
const filtroDesde = document.getElementById('filter-date-from');
const filtroHasta = document.getElementById('filter-date-to');
const botonGestionarCategorias = document.getElementById('manage-categories-btn');
const botonMovimientoNuevo = document.getElementById('register-new-movement');
const botonExportar = document.getElementById('export-btn');

// Menú de tres puntos de cada fila y aviso flotante.
const menuFila = document.getElementById('row-menu');
const botonEditarMovimiento = document.getElementById('row-menu-edit');
const botonEliminarMovimiento = document.getElementById('row-menu-delete');
const aviso = document.getElementById('toast');

// Modal de movimiento nuevo. Un "modal" es una ventana que aparece encima de la página.
const modalMovimiento = document.getElementById('movement-dialog');
const formularioMovimiento = document.getElementById('movement-form');
const campoFecha = document.getElementById('movement-date');
const campoDescripcion = document.getElementById('movement-description');
const campoCategoria = document.getElementById('movement-category');
const campoMedioPago = document.getElementById('movement-payment');
const campoMonto = document.getElementById('movement-amount');
const avisoCategorias = document.getElementById('movement-category-hint');
const errorMovimiento = document.getElementById('movement-error');
const botonCancelarMovimiento = document.getElementById('movement-cancel');
const botonGuardarMovimiento = document.getElementById('movement-save');
const tituloModalMovimiento = document.getElementById('movement-dialog-title');
const textoModalMovimiento = document.getElementById('movement-dialog-text');
const botonIngreso = document.getElementById('new-kind-income');
const botonEgreso = document.getElementById('new-kind-expense');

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

// Cambia los símbolos peligrosos del texto. Así una descripción con "<" no rompe la página.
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

// Quita tildes y mayúsculas para comparar textos. "Ácido" y "acido" quedan iguales.
function normalizarParaBuscar(texto) {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Redondea un número a 2 decimales. Evita errores como 0.1 + 0.2 = 0.30000000000000004.
function redondear(numero) {
    return Math.round(numero * 100) / 100;
}

// Convierte un número en dinero para las tarjetas: 706300 queda "$ 706.300".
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

// Convierte el monto de un movimiento para la tabla: "+ $98.400,00" o "- $142.000,00".
function formatearMontoTabla(monto, tipo) {
    // El ingreso lleva "+" y el egreso lleva "-".
    const signo = tipo === 'income' ? '+' : '-';
    // En la tabla siempre mostramos 2 decimales.
    const texto = monto.toLocaleString('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    // Unimos el signo, el símbolo de pesos y el número.
    return signo + ' $' + texto;
}

// Devuelve la fecha de hoy como texto "2026-10-25" (año-mes-día).
function fechaDeHoy() {
    // Creamos un objeto con la fecha y hora de este momento.
    const ahora = new Date();
    // Tomamos el año, el mes y el día de la hora local. No usamos toISOString porque cambia la hora.
    const anio = ahora.getFullYear();
    // Los meses de JavaScript van de 0 a 11. Por eso sumamos 1.
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    // "padStart" agrega un cero adelante: 5 pasa a "05".
    const dia = String(ahora.getDate()).padStart(2, '0');
    // Unimos las tres partes.
    return anio + '-' + mes + '-' + dia;
}

// Convierte "2026-10-12" en "12/10/2026" para mostrarlo en la tabla.
function formatearFecha(fechaIso) {
    // "split" corta el texto en partes usando el guion.
    const partes = fechaIso.split('-');
    // Armamos día/mes/año.
    return partes[2] + '/' + partes[1] + '/' + partes[0];
}

// Dice de qué página viene un movimiento creado automáticamente. Si no viene de ninguna, devuelve "".
function nombreDeOrigen(movimiento) {
    // Si no tiene origen, lo creó el usuario aquí mismo.
    if (!movimiento.origen) return '';
    // Tabla que traduce el tipo de origen al nombre de la página.
    const nombres = { 'supplier-payment': 'Suppliers', 'debtor-collection': 'Debtors' };
    // Si el tipo no está en la tabla, usamos un texto general.
    return nombres[movimiento.origen.tipo] || 'another page';
}

// Revisa si el monto es válido: mayor que 0 y con hasta 2 decimales.
function esMontoValido(texto) {
    // Quitamos los espacios.
    const limpio = texto.trim();
    // Esta regla pide: solo dígitos, y opcionalmente un punto con 1 o 2 decimales.
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return false;
    // El monto debe ser mayor que 0 y no pasar de un billón.
    const numero = Number(limpio);
    return numero > 0 && numero <= 1000000000000;
}

// Revisa si la fecha es válida: formato correcto y año razonable.
function esFechaValida(texto) {
    // Debe tener el formato año-mes-día.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
    // Sacamos el año y revisamos que esté entre 2000 y 2100.
    const anio = Number(texto.slice(0, 4));
    return anio >= 2000 && anio <= 2100;
}

// Devuelve un id nuevo: el id más grande de la lista más 1.
function siguienteId(lista) {
    // Sacamos todos los ids. Si la lista está vacía, empezamos desde 0.
    const ids = lista.map((elemento) => elemento.id);
    // El nuevo id es el mayor más uno.
    return Math.max(0, ...ids) + 1;
}

// Busca una categoría por su id. Devuelve undefined si no existe.
function buscarCategoria(id) {
    return datos.categoriasMovimientos.find((categoria) => categoria.id === id);
}

// Revisa si ya existe una categoría con ese nombre. "ignorarId" evita compararla consigo misma.
function existeCategoria(nombre, ignorarId) {
    // "some" responde sí o no: ¿alguna categoría cumple la condición?
    return datos.categoriasMovimientos.some((categoria) =>
        categoria.id !== ignorarId && categoria.nombre.toLowerCase() === nombre.toLowerCase());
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

// Busca un movimiento por su id. Devuelve undefined si no existe.
function buscarMovimiento(id) {
    return datos.movimientos.find((movimiento) => movimiento.id === id);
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
    // Si falta alguna lista, la creamos vacía. Las otras listas (productos, etc.) no se tocan.
    datos.categoriasMovimientos = datos.categoriasMovimientos || [];
    datos.movimientos = datos.movimientos || [];
}

// ---------- 5. FILTROS ----------

// Dice qué tipo eligió el usuario en los botones: "all", "income" o "expense".
function leerTipoElegido() {
    // Buscamos el botón de tipo que está marcado.
    const elegido = document.querySelector('input[name="movement-type"]:checked');
    // Si no hay ninguno marcado, mostramos todos.
    return elegido ? elegido.value : 'all';
}

// Devuelve solo los movimientos que cumplen los filtros de la pantalla.
function filtrarMovimientos() {
    // Texto del buscador, limpio y sin tildes.
    const busqueda = normalizarParaBuscar(limpiarTexto(campoBusqueda.value));
    // Valores elegidos en cada filtro.
    const tipoElegido = leerTipoElegido();
    const categoriaElegida = filtroCategoria.value;
    const medioElegido = filtroMedioPago.value;
    // Fechas elegidas. Si están vacías valen "".
    const desde = filtroDesde.value;
    const hasta = filtroHasta.value;
    // "filter" se queda solo con los movimientos que devuelven true.
    return datos.movimientos.filter((movimiento) => {
        // Si se eligió un tipo, solo pasan los de ese tipo.
        if (tipoElegido !== 'all' && movimiento.tipo !== tipoElegido) return false;
        // El buscador revisa la descripción.
        if (!normalizarParaBuscar(movimiento.descripcion).includes(busqueda)) return false;
        // Si se eligió "No category", solo pasan los movimientos sin categoría.
        if (categoriaElegida === 'none' && movimiento.categoriaId !== null) return false;
        // Si se eligió una categoría, solo pasan los movimientos de esa categoría.
        if (categoriaElegida !== 'all' && categoriaElegida !== 'none' && movimiento.categoriaId !== Number(categoriaElegida)) return false;
        // Si se eligió un medio de pago, solo pasan los que lo usan.
        if (medioElegido !== 'all' && movimiento.medioPago !== medioElegido) return false;
        // Las fechas tienen formato año-mes-día. Se pueden comparar como texto.
        if (desde !== '' && movimiento.fecha < desde) return false;
        if (hasta !== '' && movimiento.fecha > hasta) return false;
        // El movimiento pasó todos los filtros.
        return true;
    });
}

// ---------- 6. DIBUJAR LA PANTALLA ----------

// Ordena una lista: la fecha más nueva primero. Con la misma fecha, el último registrado va arriba.
function ordenarMovimientos(lista) {
    // "sort" ordena la lista. Devuelve un número negativo, positivo o cero para decidir el orden.
    return [...lista].sort((a, b) => {
        // Si las fechas son distintas, decide la fecha.
        if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
        // Si las fechas son iguales, decide el id (el id más grande es el más nuevo).
        return b.id - a.id;
    });
}

// Dibuja la tabla de movimientos. Muestra solo los que cumplen los filtros.
function dibujarTabla() {
    // Cerramos el menú de tres puntos, porque las filas van a cambiar.
    cerrarMenuFila();
    // Si no hay movimientos, mostramos un mensaje y terminamos.
    if (datos.movimientos.length === 0) {
        // "colspan=6" hace que la celda ocupe las 6 columnas.
        cuerpoTabla.innerHTML = '<tr><td colspan="6" class="movements-empty">No movements yet</td></tr>';
        return;
    }
    // Pedimos los movimientos que cumplen los filtros.
    const visibles = filtrarMovimientos();
    // Si ninguno cumple los filtros, mostramos otro mensaje.
    if (visibles.length === 0) {
        cuerpoTabla.innerHTML = '<tr><td colspan="6" class="movements-empty">No movements match your filters</td></tr>';
        return;
    }
    // Ordenamos los movimientos para mostrarlos.
    const ordenados = ordenarMovimientos(visibles);
    // Convertimos cada movimiento en una fila de la tabla y las unimos.
    cuerpoTabla.innerHTML = ordenados.map(crearFila).join('');
}

// Crea el HTML de una fila para un movimiento.
function crearFila(movimiento) {
    // Clase de la fila según el tipo. Define los colores.
    const claseFila = movimiento.tipo === 'income' ? 'movement-row--income' : 'movement-row--expense';
    // Ícono de la flecha: sube para ingresos y baja para egresos.
    const icono = movimiento.tipo === 'income' ? 'north_east' : 'south_west';
    // Buscamos la categoría del movimiento.
    const categoria = buscarCategoria(movimiento.categoriaId);
    // Color del punto de la categoría. Sin categoría, usamos un gris.
    const colorPunto = categoria ? 'var(' + categoria.color + ')' : 'var(--color-text-muted)';
    // Nombre de la categoría. Sin categoría, mostramos "No category".
    const nombreCategoria = categoria ? escaparHtml(categoria.nombre) : 'No category';
    // Texto del medio de pago. Si no se reconoce, mostramos el valor tal cual.
    const textoMedio = MEDIOS_DE_PAGO[movimiento.medioPago] || escaparHtml(movimiento.medioPago);
    // Armamos la fila. Cada ${...} se reemplaza por su valor.
    return `
        <tr class="${claseFila}" data-id="${movimiento.id}"${movimiento.origen ? ' title="Created from ' + nombreDeOrigen(movimiento) + '"' : ''}>
            <td class="specific-movements__date-column">${formatearFecha(movimiento.fecha)}</td>
            <td class="specific-movements__desc-column"><span class="material-symbols-outlined">${icono}</span> ${escaparHtml(movimiento.descripcion)}</td>
            <td class="specific-movements__category-column">
                <span class="category-chip" style="--dot-color: ${colorPunto};">${nombreCategoria}</span>
            </td>
            <td class="specific-movements__pay-method-column">${textoMedio}</td>
            <td class="specific-movements__amount-column">${formatearMontoTabla(movimiento.monto, movimiento.tipo)}</td>
            <td class="specific-movements__more-options-column">
                <button type="button" data-action="more" aria-label="More options"><span class="material-symbols-outlined">more_horiz</span></button>
            </td>
        </tr>`;
}

// Dibuja las 3 tarjetas de resumen. Muestran el mes actual y no usan los filtros.
function dibujarTarjetas() {
    // El mes actual como texto "2026-10". Las fechas guardadas empiezan igual.
    const mesActual = fechaDeHoy().slice(0, 7);
    // Nombre del mes en inglés, por ejemplo "October".
    const nombreMes = new Date().toLocaleString('en-US', { month: 'long' });
    // Acumuladores de ingresos y egresos.
    let ingresos = 0;
    let egresos = 0;
    // Recorremos todos los movimientos.
    datos.movimientos.forEach((movimiento) => {
        // Si el movimiento no es de este mes, lo ignoramos.
        if (movimiento.fecha.slice(0, 7) !== mesActual) return;
        // Sumamos según el tipo.
        if (movimiento.tipo === 'income') ingresos += movimiento.monto;
        else egresos += movimiento.monto;
    });
    // Redondeamos para evitar errores de decimales.
    ingresos = redondear(ingresos);
    egresos = redondear(egresos);
    // El balance es ingresos menos egresos.
    const balance = redondear(ingresos - egresos);
    // Escribimos los títulos con el nombre del mes.
    tituloIngresos.textContent = 'Income (' + nombreMes + ')';
    tituloEgresos.textContent = 'Expense (' + nombreMes + ')';
    tituloBalance.textContent = 'Balance (' + nombreMes + ')';
    // Escribimos los montos.
    tarjetaIngresos.textContent = formatearDinero(ingresos);
    tarjetaEgresos.textContent = formatearDinero(egresos);
    // Si el balance es negativo, mostramos un "-" y el número sin signo.
    tarjetaBalance.textContent = balance < 0 ? '- ' + formatearDinero(Math.abs(balance)) : formatearDinero(balance);
    // Si el balance es negativo, el número se pinta de rojo. Si no, de azul.
    tarjetaBalance.classList.toggle('resume__amount--negative', balance < 0);
    tarjetaBalance.classList.toggle('resume__amount--blue', balance >= 0);
}

// Dibuja las listas desplegables de categorías (la del filtro y la del modal de movimiento).
function dibujarSelectoresDeCategorias() {
    // Guardamos lo que estaba elegido en el filtro, para no perderlo.
    const elegidoEnFiltro = filtroCategoria.value;
    // Armamos las opciones: una por cada categoría.
    const opciones = datos.categoriasMovimientos
        .map((c) => `<option value="${c.id}">${escaparHtml(c.nombre)}</option>`)
        .join('');
    // Filtro: "Categories" (todas), las categorías y "No category".
    filtroCategoria.innerHTML = '<option value="all">Categories</option>' + opciones + '<option value="none">No category</option>';
    // Volvemos a elegir lo que estaba. Si ya no existe, el select queda vacío.
    filtroCategoria.value = elegidoEnFiltro;
    // Si el valor ya no existe, elegimos "all".
    if (filtroCategoria.value === '') filtroCategoria.value = 'all';
    // Modal de movimiento: primero "No category" y luego las categorías.
    campoCategoria.innerHTML = '<option value="">No category</option>' + opciones;
}

// Dibuja la lista dentro del modal de categorías.
function dibujarListaCategorias() {
    // Si no hay categorías, mostramos un mensaje.
    if (datos.categoriasMovimientos.length === 0) {
        listaCategorias.innerHTML = '<li class="category-list__empty">No categories yet</li>';
        return;
    }
    // Una fila por categoría: punto de color, nombre editable, cantidad de movimientos y botón borrar.
    listaCategorias.innerHTML = datos.categoriasMovimientos.map((categoria) => {
        // Contamos los movimientos que usan esta categoría.
        const cantidad = datos.movimientos.filter((m) => m.categoriaId === categoria.id).length;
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

// ---------- 7. MODAL DE CONFIRMACIÓN ----------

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

// ---------- 8. MOVIMIENTO NUEVO Y EDITAR ----------

// Abre el modal. Si recibe un movimiento, lo edita. Si recibe null, crea uno nuevo.
function abrirModalMovimiento(movimiento) {
    // Guardamos el id del movimiento que se edita. Si es nuevo, guardamos null.
    idEnEdicion = movimiento ? movimiento.id : null;
    // Vaciamos todos los campos. El tipo vuelve a "Income".
    formularioMovimiento.reset();
    // Borramos errores viejos.
    ocultarError(errorMovimiento);
    // Si no hay categorías, mostramos un aviso para crearlas.
    avisoCategorias.hidden = datos.categoriasMovimientos.length > 0;
    // Si estamos editando, llenamos los campos con los datos del movimiento.
    if (movimiento) {
        tituloModalMovimiento.textContent = 'Edit movement';
        textoModalMovimiento.textContent = 'Change any field and save.';
        botonGuardarMovimiento.textContent = 'Save changes';
        // Marcamos el botón de tipo que corresponde.
        if (movimiento.tipo === 'income') botonIngreso.checked = true;
        else botonEgreso.checked = true;
        campoFecha.value = movimiento.fecha;
        campoDescripcion.value = movimiento.descripcion;
        // Si no tiene categoría, el valor del campo es "" (No category).
        campoCategoria.value = movimiento.categoriaId === null ? '' : String(movimiento.categoriaId);
        campoMedioPago.value = movimiento.medioPago;
        campoMonto.value = movimiento.monto;
    } else {
        // Si el movimiento es nuevo, dejamos los textos de "movimiento nuevo" y la fecha de hoy.
        tituloModalMovimiento.textContent = 'New movement';
        textoModalMovimiento.textContent = 'Register an income or an expense.';
        botonGuardarMovimiento.textContent = 'Save movement';
        campoFecha.value = fechaDeHoy();
    }
    // Mostramos el modal.
    modalMovimiento.showModal();
    // Ponemos el cursor en el campo de la descripción.
    campoDescripcion.focus();
}

// Al presionar "New movement", abrimos el modal vacío.
botonMovimientoNuevo.addEventListener('click', () => abrirModalMovimiento(null));

// Al presionar "Cancel", cerramos el modal sin guardar.
botonCancelarMovimiento.addEventListener('click', () => modalMovimiento.close());

// Al enviar el formulario, validamos y guardamos el movimiento.
formularioMovimiento.addEventListener('submit', async (evento) => {
    // Evitamos que la página se recargue.
    evento.preventDefault();
    // Leemos el tipo elegido (Income o Expense).
    const tipo = botonIngreso.checked ? 'income' : 'expense';
    // Leemos la descripción y la limpiamos.
    const descripcion = limpiarTexto(campoDescripcion.value);
    // Revisamos cada campo. Si algo está mal, mostramos el error y terminamos.
    if (!esFechaValida(campoFecha.value)) return mostrarError(errorMovimiento, 'Choose a valid date.');
    if (descripcion === '') return mostrarError(errorMovimiento, 'Write a description.');
    if (!MEDIOS_DE_PAGO[campoMedioPago.value]) return mostrarError(errorMovimiento, 'Choose a payment method.');
    if (!esMontoValido(campoMonto.value)) return mostrarError(errorMovimiento, 'Amount must be more than 0, with up to 2 decimals.');
    // Si no eligió categoría, el valor es "" y usamos null (sin categoría).
    const categoriaId = campoCategoria.value === '' ? null : Number(campoCategoria.value);
    // Si idEnEdicion es null, creamos un movimiento. Si no, cambiamos el movimiento existente.
    if (idEnEdicion === null) {
        // Armamos el movimiento nuevo y lo agregamos a la lista.
        datos.movimientos.push({
            id: siguienteId(datos.movimientos),
            tipo: tipo,
            fecha: campoFecha.value,
            descripcion: descripcion,
            categoriaId: categoriaId,
            medioPago: campoMedioPago.value,
            monto: Number(campoMonto.value),
            // "origen" queda vacío. Más adelante servirá para movimientos creados desde Proveedores o Deudores.
            origen: null
        });
    } else {
        // Buscamos el movimiento que se está editando.
        const movimiento = buscarMovimiento(idEnEdicion);
        // Si ya no existe, avisamos y terminamos.
        if (!movimiento) return mostrarError(errorMovimiento, 'That movement no longer exists.');
        // Cambiamos sus datos. El campo "origen" no cambia.
        movimiento.tipo = tipo;
        movimiento.fecha = campoFecha.value;
        movimiento.descripcion = descripcion;
        movimiento.categoriaId = categoriaId;
        movimiento.medioPago = campoMedioPago.value;
        movimiento.monto = Number(campoMonto.value);
    }
    // Guardamos en el archivo.
    const salioBien = await guardar();
    // Si falló, avisamos y dejamos el modal abierto.
    if (!salioBien) return mostrarError(errorMovimiento, 'Could not save. Please try again.');
    // Cerramos el modal y dibujamos todo de nuevo.
    modalMovimiento.close();
    dibujarTodo();
});

// ---------- 9. GESTIONAR CATEGORÍAS ----------

// Al presionar "Manage", abrimos el modal.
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
    const id = siguienteId(datos.categoriasMovimientos);
    // El color sale de la lista de colores, uno tras otro.
    const color = COLORES_CATEGORIA[(id - 1) % COLORES_CATEGORIA.length];
    // La agregamos a la lista.
    datos.categoriasMovimientos.push({ id: id, nombre: nombre, color: color });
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
    // Cambiamos el nombre. Los movimientos se actualizan solos porque guardan el id, no el nombre.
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
    // Contamos los movimientos que usan esta categoría.
    const cantidad = datos.movimientos.filter((m) => m.categoriaId === id).length;
    // Armamos la pregunta.
    let mensaje = 'Delete the category "' + categoria.nombre + '"?';
    // Si hay movimientos, avisamos qué les pasará.
    if (cantidad > 0) {
        mensaje += ' ' + cantidad + (cantidad === 1 ? ' movement' : ' movements') + ' will change to "No category".';
    }
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion(mensaje);
    // Si dijo que no, terminamos.
    if (!acepto) return;
    // Los movimientos de esta categoría pasan a "sin categoría" (null).
    datos.movimientos.forEach((m) => {
        if (m.categoriaId === id) m.categoriaId = null;
    });
    // Quitamos la categoría de la lista.
    datos.categoriasMovimientos = datos.categoriasMovimientos.filter((c) => c.id !== id);
    // Guardamos en el archivo.
    if (!(await guardar())) return mostrarError(errorCategoria, 'Could not save. Please try again.');
    // Borramos errores y dibujamos todo de nuevo.
    ocultarError(errorCategoria);
    dibujarTodo();
});

// ---------- 10. FILTROS ----------

// Cada vez que el usuario escribe en el buscador, dibujamos la tabla de nuevo.
campoBusqueda.addEventListener('input', dibujarTabla);
// Cada vez que cambia un botón, una lista o una fecha, dibujamos la tabla de nuevo.
grupoTipo.addEventListener('change', dibujarTabla);
filtroCategoria.addEventListener('change', dibujarTabla);
filtroMedioPago.addEventListener('change', dibujarTabla);
filtroDesde.addEventListener('change', dibujarTabla);
filtroHasta.addEventListener('change', dibujarTabla);

// ---------- 11. BOTONES DE CADA FILA ----------

// Abre el menú de tres puntos debajo del botón que se presionó.
function abrirMenuFila(boton, id) {
    // Si el menú ya estaba abierto para este movimiento, lo cerramos.
    if (!menuFila.hidden && idMovimientoDelMenu === id) {
        cerrarMenuFila();
        return;
    }
    // Guardamos el movimiento del menú.
    idMovimientoDelMenu = id;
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
    // Olvidamos el movimiento del menú.
    idMovimientoDelMenu = null;
}

// Escuchamos los clics en toda la tabla.
cuerpoTabla.addEventListener('click', (evento) => {
    // Buscamos si el clic fue sobre un botón de tres puntos.
    const boton = evento.target.closest('button[data-action="more"]');
    // Si no fue sobre un botón de tres puntos, no hacemos nada.
    if (!boton) return;
    // Buscamos la fila, leemos el id del movimiento y abrimos el menú.
    abrirMenuFila(boton, Number(boton.closest('tr').dataset.id));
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
document.querySelector('.specific-movements').addEventListener('scroll', cerrarMenuFila);

// Al presionar "Edit movement" en el menú, abrimos el modal con los datos del movimiento.
botonEditarMovimiento.addEventListener('click', () => {
    // Guardamos el id antes de cerrar el menú, porque cerrarlo borra ese dato.
    const id = idMovimientoDelMenu;
    // Cerramos el menú.
    cerrarMenuFila();
    // Buscamos el movimiento. Si no existe, terminamos.
    const movimiento = buscarMovimiento(id);
    if (!movimiento) return;
    // Si lo creó otra página, no se puede editar aquí. Avisamos qué hacer.
    if (movimiento.origen) {
        return mostrarAviso('This movement was created from ' + nombreDeOrigen(movimiento) + '. To change it, delete it there and register it again.');
    }
    // Si lo creó el usuario aquí, abrimos el modal para editarlo.
    abrirModalMovimiento(movimiento);
});

// Al presionar "Delete movement" en el menú, preguntamos y borramos.
botonEliminarMovimiento.addEventListener('click', async () => {
    // Guardamos el id antes de cerrar el menú.
    const id = idMovimientoDelMenu;
    // Cerramos el menú.
    cerrarMenuFila();
    // Buscamos el movimiento. Si no existe, terminamos.
    const movimiento = buscarMovimiento(id);
    if (!movimiento) return;
    // Si lo creó otra página, no se puede borrar aquí. Avisamos qué hacer.
    if (movimiento.origen) {
        return mostrarAviso('This movement was created from ' + nombreDeOrigen(movimiento) + '. Delete it there instead.');
    }
    // Armamos un resumen del movimiento para la pregunta.
    const resumen = '"' + movimiento.descripcion + '" (' + formatearFecha(movimiento.fecha) + ', ' + formatearMontoTabla(movimiento.monto, movimiento.tipo) + ')';
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion('Delete the movement ' + resumen + '? This cannot be undone.');
    // Si dijo que no, terminamos.
    if (!acepto) return;
    // Quitamos el movimiento de la lista.
    datos.movimientos = datos.movimientos.filter((m) => m.id !== id);
    // Guardamos en el archivo. Si falla, avisamos.
    if (!(await guardar())) return mostrarAviso('Could not save. Please try again.');
    // Dibujamos todo de nuevo.
    dibujarTodo();
});

// ---------- 12. EXPORTAR ----------

// Prepara un texto para el archivo CSV: lo encierra en comillas y protege los símbolos especiales.
function textoParaCsv(texto) {
    // Convertimos lo recibido a texto.
    let limpio = String(texto);
    // Si empieza con = + - @, Excel lo podría tomar como una fórmula. Agregamos un apóstrofe adelante.
    if (/^[=+\-@\t\r]/.test(limpio)) limpio = "'" + limpio;
    // Duplicamos las comillas internas y encerramos todo entre comillas.
    return '"' + limpio.replace(/"/g, '""') + '"';
}

// Arma el contenido completo del archivo CSV con los movimientos recibidos.
function crearCsv(lista) {
    // Primera línea: los nombres de las columnas. Usamos punto y coma, que Excel en español entiende.
    const lineas = ['Date;Type;Description;Category;Payment method;Amount'];
    // Una línea por movimiento.
    lista.forEach((movimiento) => {
        // Buscamos el nombre de la categoría.
        const categoria = buscarCategoria(movimiento.categoriaId);
        // El monto lleva signo: positivo para ingresos y negativo para egresos. Los decimales llevan coma.
        const monto = (movimiento.tipo === 'income' ? '' : '-') + movimiento.monto.toFixed(2).replace('.', ',');
        // Unimos las columnas con punto y coma.
        lineas.push([
            formatearFecha(movimiento.fecha),
            movimiento.tipo === 'income' ? 'Income' : 'Expense',
            textoParaCsv(movimiento.descripcion),
            textoParaCsv(categoria ? categoria.nombre : 'No category'),
            MEDIOS_DE_PAGO[movimiento.medioPago] || textoParaCsv(movimiento.medioPago),
            monto
        ].join(';'));
    });
    // "\uFEFF" es una marca invisible que ayuda a Excel a leer bien las tildes.
    return '\uFEFF' + lineas.join('\r\n') + '\r\n';
}

// Al presionar "Export", guardamos en un archivo CSV los movimientos que se ven en la tabla.
botonExportar.addEventListener('click', async () => {
    // Tomamos los movimientos que cumplen los filtros, en el mismo orden de la tabla.
    const lista = ordenarMovimientos(filtrarMovimientos());
    // Si no hay nada que exportar, avisamos y terminamos.
    if (lista.length === 0) return mostrarAviso('There are no movements to export.');
    // "try" intenta hacer algo. Si falla, salta a "catch".
    try {
        // Le pedimos a main.js que abra la ventana de "Guardar como" y escriba el archivo.
        const resultado = await window.veyro.exportarArchivo('veyro-movements-' + fechaDeHoy() + '.csv', crearCsv(lista));
        // Si el usuario eligió un lugar y se guardó, avisamos cuántos movimientos se exportaron.
        if (resultado.estado === 'guardado') {
            mostrarAviso('Exported ' + lista.length + (lista.length === 1 ? ' movement.' : ' movements.'));
        }
    } catch (error) {
        // Mostramos el error en la consola y avisamos al usuario.
        console.error('No se pudo exportar:', error);
        mostrarAviso('Could not export the file.');
    }
});

// ---------- 13. INICIO ----------

// Esta función se ejecuta cuando la página termina de cargar.
async function iniciar() {
    // Si falta el puente de main.js, avisamos en la tabla.
    if (!window.veyro) {
        cuerpoTabla.innerHTML = '<tr><td colspan="6" class="movements-empty">Could not connect to the data file.</td></tr>';
        return;
    }
    // Leemos los datos guardados.
    await cargarDatos();
    // Dibujamos la pantalla.
    dibujarTodo();
    // Si venimos de la página de inicio con "#new" o "#new-income", abrimos el modal de movimiento nuevo.
    if (window.location.hash === '#new' || window.location.hash === '#new-income') {
        abrirModalMovimiento(null);
        // "#new-income" deja elegido el tipo Income.
        if (window.location.hash === '#new-income') botonIngreso.checked = true;
        // Borramos el "#" de la dirección para que al recargar no se abra otra vez.
        try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (error) { /* si no se puede, no pasa nada */ }
    }
}

// Ejecutamos la función de inicio.
iniciar();
