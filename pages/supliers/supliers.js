// ============================================================
// PROVEEDORES - Entregas A y B: proveedores, tabla, tarjetas, detalle, compras, pagos e historial
// ============================================================

// ---------- 1. DATOS ----------

// "datos" guarda todo lo que viene del archivo. Empieza vacío.
let datos = null;

// Colores posibles para el avatar (el cuadrito con la letra).
const COLORES_AVATAR = ['blue', 'teal', 'gray'];

// Textos de cada tipo de registro. "supplier" = proveedor. "creditor" = otro acreedor.
const TIPOS = {
    supplier: { plural: 'suppliers', vacio: 'No suppliers yet', desde: 'Supplier since' },
    creditor: { plural: 'creditors', vacio: 'No other creditors yet', desde: 'Creditor since' }
};

// Traduce el nombre de cada pestaña del HTML ("suppliers" y "creditors") al tipo que guardamos.
const TIPO_DE_PESTANA = { suppliers: 'supplier', creditors: 'creditor' };

// Medios de pago. A la izquierda va el valor interno y a la derecha el texto que ve el usuario.
const MEDIOS_DE_PAGO = {
    cash: 'Cash',
    transfer: 'Transfer',
    card: 'Card'
};

// Nombre de la categoría de Movimientos que reciben los pagos a proveedores. Se puede renombrar desde Movimientos.
const NOMBRE_CATEGORIA_PAGOS = 'Suppliers';

// Colores para las categorías nuevas. Son variables de style.css.
const COLORES_CATEGORIA = [
    '--color-chart-1',
    '--color-chart-2',
    '--color-chart-3',
    '--color-chart-4',
    '--color-chart-5',
    '--color-chart-6'
];

// Cantidad de días de plazo que se sugiere para pagar una compra.
const DIAS_DE_PLAZO = 30;

// Cantidad de días hacia adelante que cuenta como "esta semana" y como "vence pronto".
const DIAS_PRONTO = 7;

// Pestaña que se está viendo: "supplier" o "creditor".
let pestanaActiva = 'supplier';

// Id del proveedor seleccionado (el que se ve en el panel de detalle). Si vale null, no hay ninguno.
let idSeleccionado = null;

// Id del proveedor que se está editando. Si vale null, estamos creando uno nuevo.
let idEnEdicion = null;

// Si el usuario cambió a mano la fecha límite de la compra. Así no la pisamos al cambiar la fecha.
let fechaLimiteTocada = false;

// Temporizador del aviso. Sirve para que el aviso se esconda solo.
let temporizadorAviso = null;

// ---------- 2. ELEMENTOS DE LA PÁGINA ----------
// Buscamos cada elemento por su "id" y lo guardamos con un nombre fácil.

// Contenedor principal. Su clase "has-detail" muestra u oculta el panel de detalle.
const contenedor = document.getElementById('suppliers-content');

// Tarjetas de resumen.
const tarjetaTotal = document.getElementById('kpi-total-to-pay');
const tarjetaVencido = document.getElementById('kpi-overdue');
const tarjetaSemana = document.getElementById('kpi-due-week');

// Pestañas, buscador, tabla y pie de la tabla.
const grupoPestanas = document.getElementById('suppliers-tabs');
const contadorProveedores = document.getElementById('tab-suppliers-count');
const contadorAcreedores = document.getElementById('tab-creditors-count');
const campoBusqueda = document.getElementById('supplier-search');
const cuerpoTabla = document.getElementById('suppliers-body');
const textoMostrados = document.getElementById('suppliers-shown');
const textoTotal = document.getElementById('suppliers-total');
const textoPalabra = document.getElementById('suppliers-word');

// Botón de arriba.
const botonProveedorNuevo = document.getElementById('new-supplier-btn');
const botonPagoGeneral = document.getElementById('register-payment-btn');
const enlaceHistorial = document.getElementById('payment-history-link');

// Panel de detalle.
const detalleAvatar = document.getElementById('detail-avatar');
const detalleNombre = document.getElementById('detail-name');
const detalleMeta = document.getElementById('detail-meta');
const detalleContacto = document.getElementById('detail-contact-name');
const detalleTelefono = document.getElementById('detail-contact-phone');
const detalleSaldo = document.getElementById('detail-balance');
const detalleVencimiento = document.getElementById('detail-due');
const cajaSaldo = document.querySelector('.balance-box');
const listaEventos = document.getElementById('detail-movements');
const botonCerrarDetalle = document.getElementById('detail-close-btn');
const botonMasDetalle = document.getElementById('detail-more-btn');
const botonCompra = document.getElementById('detail-register-purchase');
const botonPagoDetalle = document.getElementById('detail-register-payment');

// Menú del panel de detalle (Edit y Delete).
const menuDetalle = document.getElementById('detail-menu');
const botonEditarProveedor = document.getElementById('detail-menu-edit');
const botonEliminarProveedor = document.getElementById('detail-menu-delete');

// Modal de proveedor (nuevo y editar). Un "modal" es una ventana que aparece encima de la página.
const modalProveedor = document.getElementById('supplier-dialog');
const formularioProveedor = document.getElementById('supplier-form');
const tituloModalProveedor = document.getElementById('supplier-dialog-title');
const botonProveedor = document.getElementById('supplier-kind-supplier');
const botonAcreedor = document.getElementById('supplier-kind-creditor');
const campoNombre = document.getElementById('supplier-name');
const campoRubro = document.getElementById('supplier-provides');
const campoContacto = document.getElementById('supplier-contact');
const campoTelefono = document.getElementById('supplier-phone');
const campoDesde = document.getElementById('supplier-since');
const grupoDeudaInicial = document.getElementById('supplier-opening-group');
const campoDeudaInicial = document.getElementById('supplier-opening-amount');
const campoDeudaInicialFecha = document.getElementById('supplier-opening-due');
const errorProveedor = document.getElementById('supplier-error');
const botonGuardarProveedor = document.getElementById('supplier-save');
const botonCancelarProveedor = document.getElementById('supplier-cancel');

// Modal de compra a crédito.
const modalCompra = document.getElementById('purchase-dialog');
const formularioCompra = document.getElementById('purchase-form');
const textoProveedorCompra = document.getElementById('purchase-supplier-name');
const campoCompraFecha = document.getElementById('purchase-date');
const campoCompraMonto = document.getElementById('purchase-amount');
const campoCompraNota = document.getElementById('purchase-note');
const campoCompraLimite = document.getElementById('purchase-due');
const errorCompra = document.getElementById('purchase-error');
const botonCancelarCompra = document.getElementById('purchase-cancel');

// Modal de pago.
const modalPago = document.getElementById('payment-dialog');
const formularioPago = document.getElementById('payment-form');
const campoPagoProveedor = document.getElementById('payment-supplier');
const campoPagoFecha = document.getElementById('payment-date');
const campoPagoMonto = document.getElementById('payment-amount');
const campoPagoMedio = document.getElementById('payment-method');
const textoDeudaPago = document.getElementById('payment-debt-hint');
const errorPago = document.getElementById('payment-error');
const botonCancelarPago = document.getElementById('payment-cancel');

// Modal del historial de pagos.
const modalHistorial = document.getElementById('history-dialog');
const filtroHistorial = document.getElementById('history-filter');
const cuerpoHistorial = document.getElementById('history-body');
const textoTotalHistorial = document.getElementById('history-total');
const botonCerrarHistorial = document.getElementById('history-close');

// Modal de confirmación (pregunta "¿Seguro?") y aviso flotante.
const modalConfirmar = document.getElementById('confirm-dialog');
const textoConfirmar = document.getElementById('confirm-message');
const aviso = document.getElementById('toast');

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

// Quita tildes y mayúsculas para comparar textos. "Ácido" y "acido" quedan iguales.
function normalizarParaBuscar(texto) {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Redondea un número a 2 decimales. Evita errores como 0.1 + 0.2 = 0.30000000000000004.
function redondear(numero) {
    return Math.round(numero * 100) / 100;
}

// Convierte un número en dinero: 73600 queda "$ 73.600". Con centavos: "$ 1.250,50".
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

// Convierte "2026-10-12" en un número de día. Sirve para restar fechas sin errores de horario.
function numeroDeDia(fechaIso) {
    // "split" corta el texto en partes usando el guion.
    const partes = fechaIso.split('-').map(Number);
    // Date.UTC da los milisegundos de esa fecha. Dividimos por los milisegundos de un día.
    return Date.UTC(partes[0], partes[1] - 1, partes[2]) / 86400000;
}

// Cuenta los días que hay desde la fecha A hasta la fecha B. Si B es posterior, da un número positivo.
function diasEntre(fechaA, fechaB) {
    return numeroDeDia(fechaB) - numeroDeDia(fechaA);
}

// Suma días a una fecha y devuelve la fecha nueva como texto "año-mes-día".
function sumarDias(fechaIso, dias) {
    // Calculamos el número de día nuevo y lo convertimos otra vez en fecha.
    const fecha = new Date((numeroDeDia(fechaIso) + dias) * 86400000);
    // "toISOString" da "2026-10-25T00:00:00.000Z". Tomamos solo los primeros 10 caracteres.
    return fecha.toISOString().slice(0, 10);
}

// Convierte "2026-10-12" en "12/10/2026". Con "corta" en true, omite el año si es el año actual.
function formatearFecha(fechaIso, corta) {
    // "split" corta el texto en partes usando el guion.
    const partes = fechaIso.split('-');
    // Si pidieron la versión corta y el año es el actual, mostramos solo día/mes.
    if (corta && partes[0] === fechaDeHoy().slice(0, 4)) return partes[2] + '/' + partes[1];
    // Armamos día/mes/año.
    return partes[2] + '/' + partes[1] + '/' + partes[0];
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

// Busca un proveedor por su id. Devuelve undefined si no existe.
function buscarProveedor(id) {
    return datos.proveedores.find((proveedor) => proveedor.id === id);
}

// Revisa si ya existe un proveedor con ese nombre. "ignorarId" evita compararlo consigo mismo.
function existeProveedor(nombre, ignorarId) {
    // "some" responde sí o no: ¿algún proveedor cumple la condición?
    return datos.proveedores.some((proveedor) =>
        proveedor.id !== ignorarId && proveedor.nombre.toLowerCase() === nombre.toLowerCase());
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

// ---------- 4. CÁLCULO DE LA DEUDA ----------

// Calcula cuánto se le debe a un proveedor y qué compras siguen impagas.
function calcularDeuda(proveedorId) {
    // Compras a crédito de este proveedor. Ordenamos: la fecha límite más cercana primero.
    const compras = datos.comprasProveedores
        .filter((compra) => compra.proveedorId === proveedorId)
        .sort((a, b) => {
            // Primero decide la fecha límite.
            if (a.fechaLimite !== b.fechaLimite) return a.fechaLimite < b.fechaLimite ? -1 : 1;
            // Si empatan, decide la fecha de compra.
            if (a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1;
            // Si vuelven a empatar, decide el id.
            return a.id - b.id;
        });
    // Sumamos todos los pagos hechos a este proveedor.
    let porCubrir = datos.pagosProveedores
        .filter((pago) => pago.proveedorId === proveedorId)
        .reduce((suma, pago) => suma + pago.monto, 0);
    // Lista de compras que todavía no se pagaron del todo.
    const impagas = [];
    // Recorremos las compras en orden. Los pagos cubren primero la primera compra.
    compras.forEach((compra) => {
        // Cuánto de esta compra cubren los pagos que quedan.
        const cubierto = Math.min(compra.monto, porCubrir);
        // Restamos eso a lo que queda por cubrir.
        porCubrir = redondear(porCubrir - cubierto);
        // Lo que falta pagar de esta compra.
        const pendiente = redondear(compra.monto - cubierto);
        // Si falta algo, la anotamos en la lista de impagas.
        if (pendiente > 0) impagas.push({ compra: compra, pendiente: pendiente });
    });
    // La deuda total es la suma de lo pendiente de cada compra impaga.
    const deuda = redondear(impagas.reduce((suma, item) => suma + item.pendiente, 0));
    // La próxima fecha límite es la de la primera compra impaga. Si no hay deuda, vale null.
    const proximaFecha = impagas.length > 0 ? impagas[0].compra.fechaLimite : null;
    // Devolvemos los tres datos juntos.
    return { deuda: deuda, impagas: impagas, proximaFecha: proximaFecha };
}

// Dice en qué estado está un proveedor: su clave (para el color) y su texto.
function calcularEstado(deuda, proximaFecha) {
    // Sin deuda, está al día.
    if (deuda === 0) return { clave: 'ok', texto: 'Up to date' };
    // Días que faltan para la fecha límite. Si es negativo, ya pasó.
    const dias = diasEntre(fechaDeHoy(), proximaFecha);
    // Fecha límite vencida.
    if (dias < 0) return { clave: 'overdue', texto: 'Overdue' };
    // Vence hoy.
    if (dias === 0) return { clave: 'soon', texto: 'Due today' };
    // Vence en los próximos 7 días.
    if (dias <= DIAS_PRONTO) return { clave: 'soon', texto: 'Due in ' + dias + (dias === 1 ? ' day' : ' days') };
    // Vence más adelante.
    return { clave: 'pending', texto: 'Pending' };
}

// Junta los datos de un proveedor y su deuda en un solo objeto.
function resumirProveedor(proveedor) {
    // Calculamos la deuda.
    const info = calcularDeuda(proveedor.id);
    // Devolvemos el proveedor con su deuda, su próxima fecha y su estado.
    return {
        proveedor: proveedor,
        deuda: info.deuda,
        impagas: info.impagas,
        proximaFecha: info.proximaFecha,
        estado: calcularEstado(info.deuda, info.proximaFecha)
    };
}

// Devuelve los últimos 5 eventos (compras y pagos) de un proveedor, del más nuevo al más viejo.
function obtenerEventos(proveedorId) {
    // Convertimos cada compra en un evento.
    const compras = datos.comprasProveedores
        .filter((compra) => compra.proveedorId === proveedorId)
        .map((compra) => ({
            clase: 'purchase',
            id: compra.id,
            fecha: compra.fecha,
            monto: compra.monto,
            titulo: compra.apertura ? 'Opening balance' : 'Credit purchase',
            detalle: compra.nota
        }));
    // Convertimos cada pago en un evento.
    const pagos = datos.pagosProveedores
        .filter((pago) => pago.proveedorId === proveedorId)
        .map((pago) => ({
            clase: 'payment',
            id: pago.id,
            fecha: pago.fecha,
            monto: pago.monto,
            titulo: 'Payment made',
            detalle: MEDIOS_DE_PAGO[pago.medioPago] || ''
        }));
    // Unimos las dos listas, ordenamos y nos quedamos con los primeros 5.
    return [...compras, ...pagos].sort((a, b) => {
        // Primero decide la fecha: la más nueva va primero.
        if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
        // Con la misma fecha, los pagos van antes que las compras.
        if (a.clase !== b.clase) return a.clase === 'payment' ? -1 : 1;
        // Si todo empata, decide el id.
        return b.id - a.id;
    }).slice(0, 5);
}

// ---------- 5. GUARDAR Y RECARGAR ----------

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
    // Si falta alguna lista, la creamos vacía. Las otras listas (productos, movimientos, etc.) no se tocan.
    datos.proveedores = datos.proveedores || [];
    datos.comprasProveedores = datos.comprasProveedores || [];
    datos.pagosProveedores = datos.pagosProveedores || [];
    // Los pagos crean movimientos (egresos). Por eso también necesitamos esa lista.
    datos.movimientos = datos.movimientos || [];
    // Los pagos usan una categoría de Movimientos. Y guardamos ahí un par de ajustes internos.
    datos.categoriasMovimientos = datos.categoriasMovimientos || [];
    datos.ajustes = datos.ajustes || {};
}

// ---------- 6. DIBUJAR LA PANTALLA ----------

// Dibuja las 3 tarjetas de resumen. Suman proveedores y otros acreedores.
function dibujarTarjetas() {
    // Fecha de hoy.
    const hoy = fechaDeHoy();
    // Acumuladores.
    let total = 0;
    let vencido = 0;
    let semana = 0;
    // Recorremos todos los proveedores.
    datos.proveedores.forEach((proveedor) => {
        // Calculamos sus compras impagas.
        const info = calcularDeuda(proveedor.id);
        // Sumamos cada compra impaga según su fecha límite.
        info.impagas.forEach((item) => {
            // Días que faltan para la fecha límite. Si es negativo, ya pasó.
            const dias = diasEntre(hoy, item.compra.fechaLimite);
            // Toda deuda suma al total.
            total += item.pendiente;
            // Deuda vencida.
            if (dias < 0) vencido += item.pendiente;
            // Deuda que vence entre hoy y dentro de 7 días.
            else if (dias <= DIAS_PRONTO) semana += item.pendiente;
        });
    });
    // Escribimos los montos, redondeados.
    tarjetaTotal.textContent = formatearDinero(redondear(total));
    tarjetaVencido.textContent = formatearDinero(redondear(vencido));
    tarjetaSemana.textContent = formatearDinero(redondear(semana));
}

// Dibuja las pestañas: sus cantidades y cuál está elegida.
function dibujarPestanas() {
    // Escribimos la cantidad de cada tipo.
    contadorProveedores.textContent = datos.proveedores.filter((p) => p.tipo === 'supplier').length;
    contadorAcreedores.textContent = datos.proveedores.filter((p) => p.tipo === 'creditor').length;
    // Marcamos como elegida la pestaña activa.
    grupoPestanas.querySelectorAll('button[data-tab]').forEach((boton) => {
        // "aria-selected" lo usa el CSS para pintar la pestaña elegida.
        boton.setAttribute('aria-selected', TIPO_DE_PESTANA[boton.dataset.tab] === pestanaActiva ? 'true' : 'false');
    });
}

// Dibuja la tabla de proveedores de la pestaña activa, con el filtro del buscador.
function dibujarTabla() {
    // Cerramos el menú del detalle, porque la pantalla va a cambiar.
    cerrarMenuDetalle();
    // Proveedores de la pestaña activa.
    const enPestana = datos.proveedores.filter((proveedor) => proveedor.tipo === pestanaActiva);
    // Texto del buscador, limpio y sin tildes.
    const busqueda = normalizarParaBuscar(limpiarTexto(campoBusqueda.value));
    // Nos quedamos con los que coinciden con el buscador. Se busca en el nombre y en lo que proveen.
    const visibles = enPestana.filter((proveedor) =>
        normalizarParaBuscar(proveedor.nombre + ' ' + proveedor.rubro).includes(busqueda));
    // Escribimos el pie de la tabla: "Showing X of Y suppliers".
    textoMostrados.textContent = visibles.length;
    textoTotal.textContent = enPestana.length;
    textoPalabra.textContent = TIPOS[pestanaActiva].plural;
    // Si no hay ninguno en la pestaña, mostramos un mensaje y terminamos.
    if (enPestana.length === 0) {
        // "colspan=5" hace que la celda ocupe las 5 columnas.
        cuerpoTabla.innerHTML = '<tr><td colspan="5" class="suppliers-empty">' + TIPOS[pestanaActiva].vacio + '</td></tr>';
        return;
    }
    // Si el buscador no encontró nada, mostramos otro mensaje y terminamos.
    if (visibles.length === 0) {
        cuerpoTabla.innerHTML = '<tr><td colspan="5" class="suppliers-empty">No results for your search</td></tr>';
        return;
    }
    // Calculamos la deuda de cada uno y ordenamos.
    const resumenes = visibles.map(resumirProveedor).sort((a, b) => {
        // Los que tienen deuda van primero.
        if ((a.deuda > 0) !== (b.deuda > 0)) return a.deuda > 0 ? -1 : 1;
        // Entre los que tienen deuda, decide la fecha límite más cercana.
        if (a.deuda > 0 && a.proximaFecha !== b.proximaFecha) return a.proximaFecha < b.proximaFecha ? -1 : 1;
        // En los demás casos, orden alfabético por nombre.
        return a.proveedor.nombre.localeCompare(b.proveedor.nombre, 'es', { sensitivity: 'base' });
    });
    // Convertimos cada proveedor en una fila de la tabla y las unimos.
    cuerpoTabla.innerHTML = resumenes.map(crearFila).join('');
}

// Crea el HTML de una fila para un proveedor.
function crearFila(resumen) {
    // Sacamos el proveedor del resumen.
    const proveedor = resumen.proveedor;
    // Elegimos el color del avatar según el id del proveedor.
    const colorAvatar = COLORES_AVATAR[proveedor.id % COLORES_AVATAR.length];
    // La letra del avatar es la primera letra del nombre.
    const letra = escaparHtml(proveedor.nombre.charAt(0).toUpperCase());
    // Si la fila es la seleccionada, le agregamos la clase "is-selected".
    const claseSeleccion = proveedor.id === idSeleccionado ? ' is-selected' : '';
    // Si no hay deuda, el monto se ve en gris.
    const claseMonto = resumen.deuda === 0 ? ' supplier-row__amount--zero' : '';
    // Fecha límite: sin deuda mostramos una raya.
    const fecha = resumen.proximaFecha ? formatearFecha(resumen.proximaFecha, false) : '—';
    // Armamos la fila. Cada ${...} se reemplaza por su valor.
    return `
        <tr class="supplier-row${claseSeleccion}" data-id="${proveedor.id}" data-status="${resumen.estado.clave}">
            <td>
                <div class="supplier">
                    <span class="supplier__avatar supplier__avatar--${colorAvatar}">${letra}</span>
                    <div class="supplier__info">
                        <p class="supplier__name">${escaparHtml(proveedor.nombre)}</p>
                        <p class="supplier__category">${escaparHtml(proveedor.rubro)}</p>
                    </div>
                </div>
            </td>
            <td class="supplier-row__amount${claseMonto}">${formatearDinero(resumen.deuda)}</td>
            <td class="supplier-row__date">${fecha}</td>
            <td><span class="supplier-status supplier-status--${resumen.estado.clave}">${resumen.estado.texto}</span></td>
            <td class="supplier-row__arrow"><span class="material-symbols-outlined">chevron_right</span></td>
        </tr>`;
}

// Dibuja el panel de detalle del proveedor seleccionado.
function dibujarDetalle() {
    // Buscamos el proveedor seleccionado.
    const proveedor = buscarProveedor(idSeleccionado);
    // Si no existe o no es de la pestaña activa, cerramos el panel y terminamos.
    if (!proveedor || proveedor.tipo !== pestanaActiva) {
        idSeleccionado = null;
        contenedor.classList.remove('has-detail');
        return;
    }
    // Mostramos el panel.
    contenedor.classList.add('has-detail');
    // Calculamos la deuda del proveedor.
    const resumen = resumirProveedor(proveedor);
    // Avatar, nombre y línea de datos (lo que provee y desde cuándo).
    detalleAvatar.textContent = proveedor.nombre.charAt(0).toUpperCase();
    detalleNombre.textContent = proveedor.nombre;
    detalleMeta.textContent = [proveedor.rubro, TIPOS[proveedor.tipo].desde + ' ' + proveedor.fechaAlta.slice(0, 4)]
        .filter((parte) => parte !== '').join(' · ');
    // Contacto y teléfono. Si faltan, escondemos esa línea.
    detalleContacto.textContent = proveedor.contacto;
    detalleContacto.closest('li').hidden = proveedor.contacto === '';
    detalleTelefono.textContent = proveedor.telefono;
    detalleTelefono.closest('li').hidden = proveedor.telefono === '';
    // Caja de la deuda: monto y color según el estado.
    detalleSaldo.textContent = formatearDinero(resumen.deuda);
    cajaSaldo.classList.remove('balance-box--ok', 'balance-box--overdue');
    if (resumen.estado.clave === 'ok') cajaSaldo.classList.add('balance-box--ok');
    if (resumen.estado.clave === 'overdue') cajaSaldo.classList.add('balance-box--overdue');
    // Texto de la fecha límite.
    if (resumen.deuda === 0) {
        detalleVencimiento.textContent = 'No pending payments';
    } else {
        // Días que faltan. Si es negativo, ya pasó.
        const dias = diasEntre(fechaDeHoy(), resumen.proximaFecha);
        // Armamos la frase según el caso.
        let frase = 'today';
        if (dias < 0) frase = Math.abs(dias) + (Math.abs(dias) === 1 ? ' day overdue' : ' days overdue');
        if (dias > 0) frase = 'in ' + dias + (dias === 1 ? ' day' : ' days');
        detalleVencimiento.textContent = 'Due ' + formatearFecha(resumen.proximaFecha, true) + ' · ' + frase;
    }
    // Lista de los últimos eventos.
    const eventos = obtenerEventos(proveedor.id);
    // Si no hay eventos, mostramos un mensaje.
    if (eventos.length === 0) {
        listaEventos.innerHTML = '<li class="detail-movements__empty">No movements yet</li>';
        return;
    }
    // Un elemento de lista por evento.
    listaEventos.innerHTML = eventos.map((evento) => {
        // Ícono según la clase: documento para compras, tilde para pagos.
        const icono = evento.clase === 'purchase' ? 'description' : 'check';
        // Segunda línea: la observación (si hay) y la fecha.
        const detalle = [evento.detalle, formatearFecha(evento.fecha, true)].filter((parte) => parte !== '').join(' · ');
        // Armamos el elemento. El botón de papelera borra el evento.
        return `
            <li class="detail-movement detail-movement--${evento.clase}">
                <span class="detail-movement__icon"><span class="material-symbols-outlined">${icono}</span></span>
                <div class="detail-movement__text">
                    <p class="detail-movement__title">${evento.titulo}</p>
                    <p class="detail-movement__subtitle">${escaparHtml(detalle)}</p>
                </div>
                <span class="detail-movement__amount">${formatearDinero(evento.monto)}</span>
                <button type="button" class="icon-button icon-button--small" data-event="${evento.clase}" data-event-id="${evento.id}" aria-label="Delete">
                    <span class="material-symbols-outlined">delete</span>
                </button>
            </li>`;
    }).join('');
}

// Dibuja todo de una vez. La usamos después de cada cambio.
function dibujarTodo() {
    dibujarTarjetas();
    dibujarPestanas();
    dibujarTabla();
    dibujarDetalle();
    // Si el modal del historial está abierto, también lo actualizamos.
    if (modalHistorial.hasAttribute('open')) dibujarHistorial();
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

// ---------- 8. PESTAÑAS, BUSCADOR Y SELECCIÓN ----------

// Al presionar una pestaña, la activamos.
grupoPestanas.addEventListener('click', (evento) => {
    // Buscamos si el clic fue sobre una pestaña.
    const boton = evento.target.closest('button[data-tab]');
    // Si no fue sobre una pestaña, no hacemos nada.
    if (!boton) return;
    // Activamos la pestaña y dibujamos todo de nuevo.
    pestanaActiva = TIPO_DE_PESTANA[boton.dataset.tab];
    dibujarTodo();
});

// Cada vez que el usuario escribe en el buscador, dibujamos la tabla de nuevo.
campoBusqueda.addEventListener('input', dibujarTabla);

// Al presionar una fila, mostramos su detalle. Si ya estaba abierta, la cerramos.
cuerpoTabla.addEventListener('click', (evento) => {
    // Buscamos la fila donde se hizo clic.
    const fila = evento.target.closest('tr[data-id]');
    // Si no fue sobre una fila de proveedor, no hacemos nada.
    if (!fila) return;
    // Leemos el id del proveedor.
    const id = Number(fila.dataset.id);
    // Si ya estaba seleccionado, lo deseleccionamos. Si no, lo seleccionamos.
    idSeleccionado = idSeleccionado === id ? null : id;
    // Dibujamos de nuevo la tabla y el detalle.
    dibujarTabla();
    dibujarDetalle();
});

// Al presionar la "X" del panel, lo cerramos.
botonCerrarDetalle.addEventListener('click', () => {
    idSeleccionado = null;
    dibujarTabla();
    dibujarDetalle();
});

// ---------- 9. PROVEEDOR NUEVO Y EDITAR ----------

// Abre el modal. Si recibe un proveedor, lo edita. Si recibe null, crea uno nuevo.
function abrirModalProveedor(proveedor) {
    // Guardamos el id del proveedor que se edita. Si es nuevo, guardamos null.
    idEnEdicion = proveedor ? proveedor.id : null;
    // Vaciamos todos los campos.
    formularioProveedor.reset();
    // Borramos errores viejos.
    ocultarError(errorProveedor);
    // Si estamos editando, llenamos los campos con los datos del proveedor.
    if (proveedor) {
        tituloModalProveedor.textContent = 'Edit ' + (proveedor.tipo === 'supplier' ? 'supplier' : 'creditor');
        botonGuardarProveedor.textContent = 'Save changes';
        // Marcamos el botón de tipo que corresponde.
        if (proveedor.tipo === 'supplier') botonProveedor.checked = true;
        else botonAcreedor.checked = true;
        campoNombre.value = proveedor.nombre;
        campoRubro.value = proveedor.rubro;
        campoContacto.value = proveedor.contacto;
        campoTelefono.value = proveedor.telefono;
        campoDesde.value = proveedor.fechaAlta;
        // La deuda inicial solo se pide al crear. Al editar la escondemos.
        grupoDeudaInicial.hidden = true;
    } else {
        // Si el proveedor es nuevo, el tipo sale de la pestaña activa.
        tituloModalProveedor.textContent = 'New supplier';
        botonGuardarProveedor.textContent = 'Save supplier';
        if (pestanaActiva === 'supplier') botonProveedor.checked = true;
        else botonAcreedor.checked = true;
        // La fecha de alta empieza con hoy.
        campoDesde.value = fechaDeHoy();
        // Mostramos los campos de la deuda inicial.
        grupoDeudaInicial.hidden = false;
    }
    // Mostramos el modal.
    modalProveedor.showModal();
    // Ponemos el cursor en el campo del nombre.
    campoNombre.focus();
}

// Al presionar "New supplier", abrimos el modal vacío.
botonProveedorNuevo.addEventListener('click', () => abrirModalProveedor(null));

// Al presionar "Cancel", cerramos el modal sin guardar.
botonCancelarProveedor.addEventListener('click', () => modalProveedor.close());

// Al enviar el formulario, validamos y guardamos el proveedor.
formularioProveedor.addEventListener('submit', async (evento) => {
    // Evitamos que la página se recargue.
    evento.preventDefault();
    // Leemos los textos y los limpiamos.
    const tipo = botonProveedor.checked ? 'supplier' : 'creditor';
    const nombre = limpiarTexto(campoNombre.value);
    const rubro = limpiarTexto(campoRubro.value);
    const contacto = limpiarTexto(campoContacto.value);
    const telefono = limpiarTexto(campoTelefono.value);
    // Revisamos cada campo. Si algo está mal, mostramos el error y terminamos.
    if (nombre === '') return mostrarError(errorProveedor, 'Write a name.');
    if (existeProveedor(nombre, idEnEdicion)) return mostrarError(errorProveedor, 'There is already a supplier or creditor with that name.');
    if (!esFechaValida(campoDesde.value)) return mostrarError(errorProveedor, 'Choose a valid "since" date.');
    // Revisamos la deuda inicial. Solo existe al crear un proveedor.
    const montoInicial = campoDeudaInicial.value.trim();
    const limiteInicial = campoDeudaInicialFecha.value;
    if (idEnEdicion === null && (montoInicial !== '' || limiteInicial !== '')) {
        // Si completó una de las dos cosas, debe completar las dos.
        if (montoInicial === '' || !esMontoValido(montoInicial)) return mostrarError(errorProveedor, 'Opening debt must be more than 0, with up to 2 decimals.');
        if (!esFechaValida(limiteInicial)) return mostrarError(errorProveedor, 'Choose the due date of the opening debt.');
    }
    // Si idEnEdicion es null, creamos un proveedor. Si no, cambiamos el proveedor existente.
    if (idEnEdicion === null) {
        // Armamos el proveedor nuevo y lo agregamos a la lista.
        const proveedor = {
            id: siguienteId(datos.proveedores),
            tipo: tipo,
            nombre: nombre,
            rubro: rubro,
            contacto: contacto,
            telefono: telefono,
            fechaAlta: campoDesde.value
        };
        datos.proveedores.push(proveedor);
        // Si hay deuda inicial, la guardamos como una compra llamada "Opening balance".
        if (montoInicial !== '') {
            datos.comprasProveedores.push({
                id: siguienteId(datos.comprasProveedores),
                proveedorId: proveedor.id,
                fecha: fechaDeHoy(),
                monto: Number(montoInicial),
                nota: '',
                fechaLimite: limiteInicial,
                apertura: true
            });
        }
        // Mostramos el proveedor nuevo: activamos su pestaña y lo seleccionamos.
        idSeleccionado = proveedor.id;
    } else {
        // Buscamos el proveedor que se está editando.
        const proveedor = buscarProveedor(idEnEdicion);
        // Si ya no existe, avisamos y terminamos.
        if (!proveedor) return mostrarError(errorProveedor, 'That supplier no longer exists.');
        // Cambiamos sus datos.
        proveedor.tipo = tipo;
        proveedor.nombre = nombre;
        proveedor.rubro = rubro;
        proveedor.contacto = contacto;
        proveedor.telefono = telefono;
        proveedor.fechaAlta = campoDesde.value;
    }
    // Pasamos a la pestaña del proveedor, por si cambió de tipo.
    pestanaActiva = tipo;
    // Guardamos en el archivo.
    const salioBien = await guardar();
    // Si falló, avisamos y dejamos el modal abierto.
    if (!salioBien) return mostrarError(errorProveedor, 'Could not save. Please try again.');
    // Cerramos el modal y dibujamos todo de nuevo.
    modalProveedor.close();
    dibujarTodo();
});

// ---------- 10. MENÚ DEL PANEL (EDITAR Y BORRAR PROVEEDOR) ----------

// Abre el menú debajo del botón de tres puntos.
function abrirMenuDetalle() {
    // Si ya estaba abierto, lo cerramos.
    if (!menuDetalle.hidden) {
        cerrarMenuDetalle();
        return;
    }
    // Hacemos visible el menú. Primero visible, para poder medir su ancho.
    menuDetalle.hidden = false;
    // Medimos dónde está el botón en la pantalla.
    const caja = botonMasDetalle.getBoundingClientRect();
    // Ponemos el menú justo debajo del botón, con el borde derecho alineado.
    menuDetalle.style.top = (caja.bottom + 4) + 'px';
    menuDetalle.style.left = (caja.right - menuDetalle.offsetWidth) + 'px';
}

// Cierra el menú.
function cerrarMenuDetalle() {
    menuDetalle.hidden = true;
}

// Al presionar los tres puntos, abrimos o cerramos el menú.
botonMasDetalle.addEventListener('click', abrirMenuDetalle);

// Cerramos el menú si el usuario hace clic en cualquier otro lugar.
document.addEventListener('click', (evento) => {
    // Si el clic fue dentro del menú o sobre el botón de tres puntos, no hacemos nada.
    if (evento.target.closest('#detail-menu') || evento.target.closest('#detail-more-btn')) return;
    cerrarMenuDetalle();
});

// Cerramos el menú con la tecla Esc.
document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') cerrarMenuDetalle();
});

// Al presionar "Edit supplier", abrimos el modal con los datos del proveedor.
botonEditarProveedor.addEventListener('click', () => {
    // Cerramos el menú.
    cerrarMenuDetalle();
    // Buscamos el proveedor seleccionado. Si existe, abrimos el modal para editarlo.
    const proveedor = buscarProveedor(idSeleccionado);
    if (proveedor) abrirModalProveedor(proveedor);
});

// Al presionar "Delete supplier", revisamos, preguntamos y borramos.
botonEliminarProveedor.addEventListener('click', async () => {
    // Cerramos el menú.
    cerrarMenuDetalle();
    // Buscamos el proveedor seleccionado. Si no existe, terminamos.
    const proveedor = buscarProveedor(idSeleccionado);
    if (!proveedor) return;
    // No se puede borrar un proveedor con deuda.
    if (calcularDeuda(proveedor.id).deuda > 0) {
        return mostrarAviso('You cannot delete a supplier that has a pending debt.');
    }
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion('Delete "' + proveedor.nombre + '"? Its purchases and payments history will be deleted too.');
    // Si dijo que no, terminamos.
    if (!acepto) return;
    // Guardamos el id para usarlo abajo.
    const id = proveedor.id;
    // Borramos el proveedor y todo su historial.
    datos.proveedores = datos.proveedores.filter((p) => p.id !== id);
    datos.comprasProveedores = datos.comprasProveedores.filter((c) => c.proveedorId !== id);
    datos.pagosProveedores = datos.pagosProveedores.filter((p) => p.proveedorId !== id);
    // Los movimientos que se crearon desde este proveedor se conservan como movimientos normales.
    (datos.movimientos || []).forEach((movimiento) => {
        if (movimiento.origen && movimiento.origen.proveedorId === id) movimiento.origen = null;
    });
    // Cerramos el panel de detalle.
    idSeleccionado = null;
    // Guardamos en el archivo. Si falla, avisamos.
    if (!(await guardar())) return mostrarAviso('Could not save. Please try again.');
    // Dibujamos todo de nuevo.
    dibujarTodo();
});

// ---------- 11. COMPRA A CRÉDITO ----------

// Al presionar "Register credit purchase", abrimos el modal.
botonCompra.addEventListener('click', () => {
    // Buscamos el proveedor seleccionado. Si no existe, terminamos.
    const proveedor = buscarProveedor(idSeleccionado);
    if (!proveedor) return;
    // Vaciamos todos los campos y los errores.
    formularioCompra.reset();
    ocultarError(errorCompra);
    // Mostramos el nombre del proveedor.
    textoProveedorCompra.textContent = proveedor.nombre;
    // La fecha de la compra empieza con hoy y la fecha límite con hoy más 30 días.
    campoCompraFecha.value = fechaDeHoy();
    campoCompraLimite.value = sumarDias(fechaDeHoy(), DIAS_DE_PLAZO);
    // El usuario todavía no cambió la fecha límite a mano.
    fechaLimiteTocada = false;
    // Mostramos el modal.
    modalCompra.showModal();
    // Ponemos el cursor en el campo del monto.
    campoCompraMonto.focus();
});

// Si el usuario cambia la fecha límite a mano, lo recordamos.
campoCompraLimite.addEventListener('input', () => { fechaLimiteTocada = true; });

// Si cambia la fecha de compra y no tocó la fecha límite, la recalculamos.
campoCompraFecha.addEventListener('change', () => {
    // Si ya tocó la fecha límite, no la cambiamos.
    if (fechaLimiteTocada) return;
    // Si la fecha de compra no es válida, no hacemos nada.
    if (!esFechaValida(campoCompraFecha.value)) return;
    // Fecha límite = fecha de compra + 30 días.
    campoCompraLimite.value = sumarDias(campoCompraFecha.value, DIAS_DE_PLAZO);
});

// Al presionar "Cancel", cerramos el modal sin guardar.
botonCancelarCompra.addEventListener('click', () => modalCompra.close());

// Al enviar el formulario, validamos y guardamos la compra.
formularioCompra.addEventListener('submit', async (evento) => {
    // Evitamos que la página se recargue.
    evento.preventDefault();
    // Buscamos el proveedor seleccionado. Si no existe, avisamos y terminamos.
    const proveedor = buscarProveedor(idSeleccionado);
    if (!proveedor) return mostrarError(errorCompra, 'That supplier no longer exists.');
    // Revisamos cada campo. Si algo está mal, mostramos el error y terminamos.
    if (!esFechaValida(campoCompraFecha.value)) return mostrarError(errorCompra, 'Choose a valid purchase date.');
    if (!esMontoValido(campoCompraMonto.value)) return mostrarError(errorCompra, 'Amount must be more than 0, with up to 2 decimals.');
    if (!esFechaValida(campoCompraLimite.value)) return mostrarError(errorCompra, 'Choose a valid due date.');
    // La fecha límite no puede ser anterior a la fecha de compra. Las fechas se comparan como texto.
    if (campoCompraLimite.value < campoCompraFecha.value) return mostrarError(errorCompra, 'The due date cannot be before the purchase date.');
    // Agregamos la compra a la lista.
    datos.comprasProveedores.push({
        id: siguienteId(datos.comprasProveedores),
        proveedorId: proveedor.id,
        fecha: campoCompraFecha.value,
        monto: Number(campoCompraMonto.value),
        nota: limpiarTexto(campoCompraNota.value),
        fechaLimite: campoCompraLimite.value,
        apertura: false
    });
    // Guardamos en el archivo.
    const salioBien = await guardar();
    // Si falló, avisamos y dejamos el modal abierto.
    if (!salioBien) return mostrarError(errorCompra, 'Could not save. Please try again.');
    // Cerramos el modal y dibujamos todo de nuevo.
    modalCompra.close();
    dibujarTodo();
});

// Al presionar la papelera de un evento, lo borramos. Escuchamos los clics en toda la lista.
listaEventos.addEventListener('click', async (evento) => {
    // Buscamos si el clic fue sobre un botón de papelera.
    const boton = evento.target.closest('button[data-event]');
    // Si no fue sobre una papelera, no hacemos nada.
    if (!boton) return;
    // Leemos el id del evento.
    const id = Number(boton.dataset.eventId);
    // Si es un pago, usamos la función que borra pagos.
    if (boton.dataset.event === 'payment') return eliminarPago(id);
    // Si no, es una compra. Buscamos la compra.
    const compra = datos.comprasProveedores.find((c) => c.id === id);
    if (!compra) return;
    // Revisamos que los pagos no queden mayores que las compras.
    const totalCompras = datos.comprasProveedores
        .filter((c) => c.proveedorId === compra.proveedorId)
        .reduce((suma, c) => suma + c.monto, 0);
    const totalPagos = datos.pagosProveedores
        .filter((p) => p.proveedorId === compra.proveedorId)
        .reduce((suma, p) => suma + p.monto, 0);
    // Si al borrarla los pagos superarían las compras, no se puede.
    if (redondear(totalCompras - compra.monto) < redondear(totalPagos)) {
        return mostrarAviso('This purchase is already covered by payments. Delete those payments first.');
    }
    // Armamos la pregunta con el monto y la fecha.
    const mensaje = 'Delete this purchase of ' + formatearDinero(compra.monto) + ' (' + formatearFecha(compra.fecha, false) + ')? The debt will decrease.';
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion(mensaje);
    // Si dijo que no, terminamos.
    if (!acepto) return;
    // Quitamos la compra de la lista.
    datos.comprasProveedores = datos.comprasProveedores.filter((c) => c.id !== id);
    // Guardamos en el archivo. Si falla, avisamos.
    if (!(await guardar())) return mostrarAviso('Could not save. Please try again.');
    // Dibujamos todo de nuevo.
    dibujarTodo();
});

// ---------- 12. REGISTRAR PAGO ----------

// Devuelve la categoría de Movimientos para los pagos a proveedores. Si no existe, la crea.
function obtenerCategoriaDePagos() {
    // Primero buscamos la categoría que usamos antes, por su id. Así sigue valiendo aunque la renombren.
    let categoria = datos.categoriasMovimientos.find((c) => c.id === datos.ajustes.categoriaPagosId);
    // Si existe, la usamos.
    if (categoria) return categoria;
    // Si no, buscamos una categoría con el nombre "Suppliers" (sin distinguir mayúsculas).
    categoria = datos.categoriasMovimientos.find((c) => c.nombre.toLowerCase() === NOMBRE_CATEGORIA_PAGOS.toLowerCase());
    // Si tampoco existe, la creamos con un id nuevo y un color de la lista.
    if (!categoria) {
        const id = siguienteId(datos.categoriasMovimientos);
        categoria = { id: id, nombre: NOMBRE_CATEGORIA_PAGOS, color: COLORES_CATEGORIA[(id - 1) % COLORES_CATEGORIA.length] };
        datos.categoriasMovimientos.push(categoria);
    }
    // Recordamos el id de esta categoría para la próxima vez.
    datos.ajustes.categoriaPagosId = categoria.id;
    // Devolvemos la categoría.
    return categoria;
}

// Una sola vez: pone la categoría a los pagos viejos que quedaron "sin categoría".
async function categorizarPagosAntiguos() {
    // Si ya se hizo antes, no hacemos nada.
    if (datos.ajustes.pagosCategorizados) return;
    // Buscamos los egresos de pagos a proveedores que no tienen categoría.
    const pendientes = datos.movimientos.filter((m) =>
        m.origen && m.origen.tipo === 'supplier-payment' && m.categoriaId === null);
    // Si hay alguno, les ponemos la categoría de pagos.
    if (pendientes.length > 0) {
        const categoria = obtenerCategoriaDePagos();
        pendientes.forEach((m) => { m.categoriaId = categoria.id; });
    }
    // Anotamos que ya se hizo. Así no vuelve a pasar si el usuario borra la categoría después.
    datos.ajustes.pagosCategorizados = true;
    // Guardamos en el archivo.
    await guardar();
}

// Devuelve los proveedores que tienen deuda, con su resumen, ordenados por nombre.
function proveedoresConDeuda() {
    return datos.proveedores
        .map(resumirProveedor)
        .filter((resumen) => resumen.deuda > 0)
        .sort((a, b) => a.proveedor.nombre.localeCompare(b.proveedor.nombre, 'es', { sensitivity: 'base' }));
}

// Pone en el campo del monto toda la deuda del proveedor elegido.
function actualizarMontoPago() {
    // Buscamos el proveedor elegido en la lista y calculamos su deuda.
    const proveedor = buscarProveedor(Number(campoPagoProveedor.value));
    if (!proveedor) return;
    const deuda = calcularDeuda(proveedor.id).deuda;
    // El monto empieza con toda la deuda. El usuario lo puede bajar para un pago parcial.
    campoPagoMonto.value = deuda;
    // Mostramos la deuda debajo del campo.
    textoDeudaPago.textContent = 'Pending debt: ' + formatearDinero(deuda);
}

// Abre el modal de pago. Si recibe un id, ese proveedor aparece elegido. Si recibe null, se elige en la lista.
function abrirModalPago(idElegido) {
    // Buscamos los proveedores con deuda.
    const conDeuda = proveedoresConDeuda();
    // Si ninguno tiene deuda, avisamos y terminamos.
    if (conDeuda.length === 0) return mostrarAviso('No supplier has a pending debt.');
    // Si el proveedor recibido no tiene deuda, avisamos y terminamos.
    if (idElegido !== null && !conDeuda.some((resumen) => resumen.proveedor.id === idElegido)) {
        return mostrarAviso('This supplier has no pending debt.');
    }
    // Vaciamos todos los campos y los errores.
    formularioPago.reset();
    ocultarError(errorPago);
    // Llenamos la lista de proveedores: nombre y deuda.
    campoPagoProveedor.innerHTML = conDeuda.map((resumen) =>
        `<option value="${resumen.proveedor.id}">${escaparHtml(resumen.proveedor.nombre)} - ${formatearDinero(resumen.deuda)}</option>`
    ).join('');
    // Si venimos del panel, elegimos ese proveedor.
    if (idElegido !== null) campoPagoProveedor.value = String(idElegido);
    // La fecha empieza con hoy. El medio de pago queda sin elegir.
    campoPagoFecha.value = fechaDeHoy();
    campoPagoMedio.value = '';
    // Ponemos el monto con toda la deuda.
    actualizarMontoPago();
    // Mostramos el modal.
    modalPago.showModal();
    // Ponemos el cursor en el monto y seleccionamos el número.
    campoPagoMonto.focus();
    campoPagoMonto.select();
}

// Botón de arriba: el proveedor se elige en el modal. Botón del panel: ya viene elegido.
botonPagoGeneral.addEventListener('click', () => abrirModalPago(null));
botonPagoDetalle.addEventListener('click', () => abrirModalPago(idSeleccionado));

// Si el usuario cambia de proveedor, el monto vuelve a ser toda la deuda de ese proveedor.
campoPagoProveedor.addEventListener('change', actualizarMontoPago);

// Al presionar "Cancel", cerramos el modal sin guardar.
botonCancelarPago.addEventListener('click', () => modalPago.close());

// Al enviar el formulario, validamos y guardamos el pago.
formularioPago.addEventListener('submit', async (evento) => {
    // Evitamos que la página se recargue.
    evento.preventDefault();
    // Buscamos el proveedor elegido. Si no existe, avisamos y terminamos.
    const proveedor = buscarProveedor(Number(campoPagoProveedor.value));
    if (!proveedor) return mostrarError(errorPago, 'Choose a supplier.');
    // Calculamos su deuda actual.
    const deuda = calcularDeuda(proveedor.id).deuda;
    // Revisamos cada campo. Si algo está mal, mostramos el error y terminamos.
    if (!esFechaValida(campoPagoFecha.value)) return mostrarError(errorPago, 'Choose a valid date.');
    if (!esMontoValido(campoPagoMonto.value)) return mostrarError(errorPago, 'Amount must be more than 0, with up to 2 decimals.');
    if (Number(campoPagoMonto.value) > deuda) return mostrarError(errorPago, 'The amount cannot be more than the pending debt (' + formatearDinero(deuda) + ').');
    if (!MEDIOS_DE_PAGO[campoPagoMedio.value]) return mostrarError(errorPago, 'Choose a payment method.');
    // Leemos los valores ya revisados.
    const monto = Number(campoPagoMonto.value);
    const fecha = campoPagoFecha.value;
    const medio = campoPagoMedio.value;
    // Buscamos la categoría de pagos a proveedores. Si no existe, se crea.
    const categoriaPagos = obtenerCategoriaDePagos();
    // Calculamos los ids nuevos del pago y del movimiento.
    const idPago = siguienteId(datos.pagosProveedores);
    const idMovimiento = siguienteId(datos.movimientos);
    // Guardamos el pago. Lo unimos con su movimiento mediante "movimientoId".
    datos.pagosProveedores.push({
        id: idPago,
        proveedorId: proveedor.id,
        fecha: fecha,
        monto: monto,
        medioPago: medio,
        movimientoId: idMovimiento
    });
    // Creamos el egreso en Movimientos. "origen" dice que viene de Proveedores.
    datos.movimientos.push({
        id: idMovimiento,
        tipo: 'expense',
        fecha: fecha,
        descripcion: 'Payment to ' + proveedor.nombre,
        categoriaId: categoriaPagos.id,
        medioPago: medio,
        monto: monto,
        origen: { tipo: 'supplier-payment', proveedorId: proveedor.id, pagoId: idPago }
    });
    // Mostramos el proveedor pagado: activamos su pestaña y lo seleccionamos.
    pestanaActiva = proveedor.tipo;
    idSeleccionado = proveedor.id;
    // Guardamos en el archivo.
    const salioBien = await guardar();
    // Si falló, avisamos y dejamos el modal abierto.
    if (!salioBien) return mostrarError(errorPago, 'Could not save. Please try again.');
    // Cerramos el modal, dibujamos todo de nuevo y avisamos.
    modalPago.close();
    dibujarTodo();
    mostrarAviso('Payment of ' + formatearDinero(monto) + ' registered. It was added to Movements.');
});

// Borra un pago y el egreso que se creó en Movimientos.
async function eliminarPago(id) {
    // Buscamos el pago. Si no existe, terminamos.
    const pago = datos.pagosProveedores.find((p) => p.id === id);
    if (!pago) return;
    // Armamos la pregunta con el monto y la fecha.
    const mensaje = 'Delete this payment of ' + formatearDinero(pago.monto) + ' (' + formatearFecha(pago.fecha, false) + ')? The expense created in Movements will also be deleted.';
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion(mensaje);
    // Si dijo que no, terminamos.
    if (!acepto) return;
    // Quitamos el pago de la lista.
    datos.pagosProveedores = datos.pagosProveedores.filter((p) => p.id !== id);
    // Quitamos el egreso unido a este pago.
    datos.movimientos = datos.movimientos.filter((m) =>
        m.id !== pago.movimientoId && !(m.origen && m.origen.tipo === 'supplier-payment' && m.origen.pagoId === id));
    // Guardamos en el archivo. Si falla, avisamos.
    if (!(await guardar())) return mostrarAviso('Could not save. Please try again.');
    // Dibujamos todo de nuevo.
    dibujarTodo();
}

// ---------- 13. HISTORIAL DE PAGOS ----------

// Dibuja el historial: el filtro por proveedor, la tabla y el total.
function dibujarHistorial() {
    // Guardamos lo que estaba elegido en el filtro, para no perderlo.
    const elegido = filtroHistorial.value || 'all';
    // Buscamos los proveedores que tienen al menos un pago. "Set" evita repetidos.
    const ids = [...new Set(datos.pagosProveedores.map((pago) => pago.proveedorId))];
    // Convertimos los ids en proveedores y los ordenamos por nombre.
    const conPagos = ids.map(buscarProveedor).filter(Boolean)
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
    // Llenamos el filtro: "All suppliers" y uno por proveedor.
    filtroHistorial.innerHTML = '<option value="all">All suppliers</option>' +
        conPagos.map((p) => `<option value="${p.id}">${escaparHtml(p.nombre)}</option>`).join('');
    // Volvemos a elegir lo que estaba. Si ya no existe, elegimos "all".
    filtroHistorial.value = elegido;
    if (filtroHistorial.value === '') filtroHistorial.value = 'all';
    // Nos quedamos con los pagos del proveedor elegido. Ordenamos: el más nuevo primero.
    const lista = datos.pagosProveedores
        .filter((pago) => filtroHistorial.value === 'all' || pago.proveedorId === Number(filtroHistorial.value))
        .sort((a, b) => {
            // Primero decide la fecha. Con la misma fecha, decide el id.
            if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
            return b.id - a.id;
        });
    // Si no hay pagos, mostramos un mensaje.
    if (lista.length === 0) {
        cuerpoHistorial.innerHTML = '<tr><td colspan="5" class="suppliers-empty">No payments yet</td></tr>';
        textoTotalHistorial.textContent = 'Total: ' + formatearDinero(0);
        return;
    }
    // Una fila por pago.
    cuerpoHistorial.innerHTML = lista.map((pago) => {
        // Buscamos el proveedor del pago.
        const proveedor = buscarProveedor(pago.proveedorId);
        // Armamos la fila.
        return `
            <tr>
                <td class="history-table__date">${formatearFecha(pago.fecha, false)}</td>
                <td class="history-table__name">${proveedor ? escaparHtml(proveedor.nombre) : '-'}</td>
                <td>${MEDIOS_DE_PAGO[pago.medioPago] || ''}</td>
                <td class="history-table__amount">${formatearDinero(pago.monto)}</td>
                <td class="history-table__action">
                    <button type="button" class="icon-button icon-button--small" data-payment-id="${pago.id}" aria-label="Delete payment">
                        <span class="material-symbols-outlined">delete</span>
                    </button>
                </td>
            </tr>`;
    }).join('');
    // Escribimos el total de los pagos que se ven.
    const total = redondear(lista.reduce((suma, pago) => suma + pago.monto, 0));
    textoTotalHistorial.textContent = 'Total: ' + formatearDinero(total) + ' · ' + lista.length + (lista.length === 1 ? ' payment' : ' payments');
}

// Al presionar "View payment history", abrimos el modal con todos los pagos.
enlaceHistorial.addEventListener('click', () => {
    // Empezamos mostrando todos los proveedores.
    filtroHistorial.value = 'all';
    // Dibujamos el historial y mostramos el modal.
    dibujarHistorial();
    modalHistorial.showModal();
});

// Cada vez que cambia el filtro, dibujamos el historial de nuevo.
filtroHistorial.addEventListener('change', dibujarHistorial);

// Al presionar "Close", cerramos el modal.
botonCerrarHistorial.addEventListener('click', () => modalHistorial.close());

// Al presionar la papelera de un pago del historial, lo borramos.
cuerpoHistorial.addEventListener('click', (evento) => {
    // Buscamos si el clic fue sobre un botón de papelera.
    const boton = evento.target.closest('button[data-payment-id]');
    // Si fue sobre una papelera, borramos ese pago.
    if (boton) eliminarPago(Number(boton.dataset.paymentId));
});

// ---------- 14. INICIO ----------

// Esta función se ejecuta cuando la página termina de cargar.
async function iniciar() {
    // Si falta el puente de main.js, avisamos en la tabla.
    if (!window.veyro) {
        cuerpoTabla.innerHTML = '<tr><td colspan="5" class="suppliers-empty">Could not connect to the data file.</td></tr>';
        return;
    }
    // Leemos los datos guardados.
    await cargarDatos();
    // Una sola vez: damos categoría a los pagos viejos.
    await categorizarPagosAntiguos();
    // Dibujamos la pantalla.
    dibujarTodo();
}

// Ejecutamos la función de inicio.
iniciar();
