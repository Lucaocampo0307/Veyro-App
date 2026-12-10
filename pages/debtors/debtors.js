// ============================================================
// DEUDORES - Entregas A y B: deudores, tabla, filtros, paneles, baja de deudas y cobros
// ============================================================

// ---------- 1. DATOS ----------

// "datos" guarda todo lo que viene del archivo. Empieza vacío.
let datos = null;

// Colores posibles para el avatar (el cuadrito con las letras).
const COLORES_AVATAR = ['blue', 'teal', 'gray'];

// Texto de cada tipo que se muestra en la tabla.
const TEXTO_TIPO = {
    sale: 'Sale',
    various: 'Various',
    delinquent: 'Delinquent',
    uncollectible: 'Uncollectible',
    collected: 'Collected'
};

// Medios de pago. A la izquierda va el valor interno y a la derecha el texto que ve el usuario.
const MEDIOS_DE_PAGO = {
    cash: 'Cash',
    transfer: 'Transfer',
    card: 'Card'
};

// Nombre de la categoría de Movimientos que reciben los cobros. Se puede renombrar desde Movimientos.
const NOMBRE_CATEGORIA_COBROS = 'Collections';

// Colores para las categorías nuevas. Son variables de style.css.
const COLORES_CATEGORIA = [
    '--color-chart-1',
    '--color-chart-2',
    '--color-chart-3',
    '--color-chart-4',
    '--color-chart-5',
    '--color-chart-6'
];

// Cantidad de próximos cobros que muestra el panel "Upcoming collections".
const CANTIDAD_PROXIMOS = 3;

// Id del deudor que se está editando. Si vale null, estamos creando uno nuevo.
let idEnEdicion = null;

// Id del deudor cuyo menú de tres puntos está abierto. Si vale null, no hay menú abierto.
let idDelMenu = null;

// Id del deudor que se ve en el modal "View".
let idVista = null;

// Temporizador del aviso. Sirve para que el aviso se esconda solo.
let temporizadorAviso = null;

// ---------- 2. ELEMENTOS DE LA PÁGINA ----------
// Buscamos cada elemento por su "id" y lo guardamos con un nombre fácil.

// Botones de arriba.
const botonDeudorNuevo = document.getElementById('new-debtor-btn');
const botonCobroGeneral = document.getElementById('register-collection-btn');

// Tarjetas de resumen.
const tarjetaTotal = document.getElementById('kpi-total-owed');
const tarjetaAlDia = document.getElementById('kpi-on-time');
const tarjetaMoroso = document.getElementById('kpi-delinquent');
const tarjetaIncobrable = document.getElementById('kpi-uncollectible');

// Filtros, buscador y tabla.
const grupoFiltros = document.getElementById('debtor-filters');
const campoBusqueda = document.getElementById('debtor-search');
const cuerpoTabla = document.getElementById('debtors-body');

// Paneles de abajo.
const barraEstado = document.getElementById('debt-status-bar');
const leyendaEstado = document.getElementById('debt-status-legend');
const listaProximos = document.getElementById('upcoming-list');
const enlaceCalendario = document.getElementById('view-calendar-link');

// Modal de deudor (nuevo y editar). Un "modal" es una ventana que aparece encima de la página.
const modalDeudor = document.getElementById('debtor-dialog');
const formularioDeudor = document.getElementById('debtor-form');
const tituloModalDeudor = document.getElementById('debtor-dialog-title');
const botonVenta = document.getElementById('debtor-kind-sale');
const botonVarios = document.getElementById('debtor-kind-various');
const campoNombre = document.getElementById('debtor-name');
const campoMonto = document.getElementById('debtor-amount');
const campoLimite = document.getElementById('debtor-due');
const campoNota = document.getElementById('debtor-note');
const errorDeudor = document.getElementById('debtor-error');
const botonGuardarDeudor = document.getElementById('debtor-save');
const botonCancelarDeudor = document.getElementById('debtor-cancel');

// Modal de cobro.
const modalCobro = document.getElementById('collect-dialog');
const formularioCobro = document.getElementById('collect-form');
const campoCobroDeudor = document.getElementById('collect-debtor');
const campoCobroFecha = document.getElementById('collect-date');
const campoCobroMonto = document.getElementById('collect-amount');
const campoCobroMedio = document.getElementById('collect-method');
const textoSaldoCobro = document.getElementById('collect-balance-hint');
const errorCobro = document.getElementById('collect-error');
const botonCancelarCobro = document.getElementById('collect-cancel');

// Modal "View" (detalle de una deuda).
const modalDetalle = document.getElementById('view-dialog');
const detalleNombre = document.getElementById('view-name');
const detalleTipo = document.getElementById('view-type');
const detalleOriginal = document.getElementById('view-original');
const detalleCobrado = document.getElementById('view-collected');
const detalleSaldo = document.getElementById('view-balance');
const detalleVence = document.getElementById('view-due');
const detalleNota = document.getElementById('view-note');
const listaCobros = document.getElementById('view-collections');
const botonReactivar = document.getElementById('view-reactivate');
const botonBorrarDetalle = document.getElementById('view-delete');
const botonCerrarDetalle = document.getElementById('view-close');

// Modal del calendario (lista de cobros futuros).
const modalCalendario = document.getElementById('calendar-dialog');
const cuerpoCalendario = document.getElementById('calendar-body');
const botonCerrarCalendario = document.getElementById('calendar-close');

// Menú de tres puntos de cada fila.
const menuFila = document.getElementById('row-menu');
const botonVerDetalle = document.getElementById('row-menu-view');
const botonEditar = document.getElementById('row-menu-edit');
const botonBaja = document.getElementById('row-menu-writeoff');
const botonEliminar = document.getElementById('row-menu-delete');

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

// Convierte un número en dinero: 52500 queda "$ 52.500". Con centavos: "$ 1.250,50".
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

// Convierte "2026-10-12" en "12/10/2026". Con "corta" en true, omite el año si es el año actual.
function formatearFecha(fechaIso, corta) {
    // "split" corta el texto en partes usando el guion.
    const partes = fechaIso.split('-');
    // Si pidieron la versión corta y el año es el actual, mostramos solo día/mes.
    if (corta && partes[0] === fechaDeHoy().slice(0, 4)) return partes[2] + '/' + partes[1];
    // Armamos día/mes/año.
    return partes[2] + '/' + partes[1] + '/' + partes[0];
}

// Escribe "1 day" o "5 days" según la cantidad.
function textoDias(cantidad) {
    return cantidad + (cantidad === 1 ? ' day' : ' days');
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

// Busca un deudor por su id. Devuelve undefined si no existe.
function buscarDeudor(id) {
    return datos.deudores.find((deudor) => deudor.id === id);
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

// ---------- 4. CÁLCULOS ----------

// Junta los datos de una deuda: cuánto se cobró, cuánto falta, qué tipo se muestra y qué texto va en "Due date".
function resumirDeudor(deudor) {
    // Fecha de hoy.
    const hoy = fechaDeHoy();
    // Cobros de este deudor.
    const cobros = datos.cobrosDeudores.filter((cobro) => cobro.deudorId === deudor.id);
    // Suma de todo lo cobrado.
    const cobrado = redondear(cobros.reduce((suma, cobro) => suma + cobro.monto, 0));
    // Lo que falta cobrar. Nunca baja de 0.
    const saldo = Math.max(0, redondear(deudor.monto - cobrado));
    // Fecha del último cobro. Si no hay cobros, vale null.
    const ultimoCobro = cobros.length > 0 ? cobros.map((c) => c.fecha).sort().pop() : null;
    // Elegimos el tipo que se muestra. El orden importa: cobrada, incobrable, morosa y, si no, el tipo elegido.
    let tipoMostrado = deudor.tipo;
    if (saldo === 0) tipoMostrado = 'collected';
    else if (deudor.baja) tipoMostrado = 'uncollectible';
    else if (deudor.fechaLimite < hoy) tipoMostrado = 'delinquent';
    // Armamos el texto de la columna "Due date".
    let textoVence = '';
    if (tipoMostrado === 'collected') {
        textoVence = ultimoCobro ? 'Collected on ' + formatearFecha(ultimoCobro, true) : '—';
    } else if (tipoMostrado === 'uncollectible') {
        textoVence = 'Written off on ' + formatearFecha(deudor.baja, true);
    } else if (tipoMostrado === 'delinquent') {
        textoVence = textoDias(diasEntre(deudor.fechaLimite, hoy)) + ' ago';
    } else {
        // Días que faltan para la fecha límite.
        const dias = diasEntre(hoy, deudor.fechaLimite);
        textoVence = formatearFecha(deudor.fechaLimite, false) + ' · ' + (dias === 0 ? 'today' : 'in ' + textoDias(dias));
    }
    // Porcentaje ya cobrado, para la barra.
    const relleno = Math.min(100, Math.round((cobrado / deudor.monto) * 100));
    // Devolvemos todo junto.
    return {
        deudor: deudor,
        cobrado: cobrado,
        saldo: saldo,
        ultimoCobro: ultimoCobro,
        tipoMostrado: tipoMostrado,
        textoVence: textoVence,
        relleno: relleno
    };
}

// Devuelve el resumen de todas las deudas.
function resumirTodos() {
    return datos.deudores.map(resumirDeudor);
}

// Devuelve el texto de las letras del avatar: "Rosa Medina" da "RM".
function obtenerIniciales(nombre) {
    // Cortamos el nombre en palabras.
    const palabras = nombre.split(' ');
    // Con dos o más palabras, tomamos la primera letra de las dos primeras.
    if (palabras.length >= 2) return (palabras[0].charAt(0) + palabras[1].charAt(0)).toUpperCase();
    // Con una sola palabra, tomamos sus dos primeras letras.
    return nombre.slice(0, 2).toUpperCase();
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
    datos.deudores = datos.deudores || [];
    datos.cobrosDeudores = datos.cobrosDeudores || [];
    // Los cobros crean movimientos (ingresos) en una categoría. Y guardamos ahí un ajuste interno.
    datos.movimientos = datos.movimientos || [];
    datos.categoriasMovimientos = datos.categoriasMovimientos || [];
    datos.ajustes = datos.ajustes || {};
}

// ---------- 6. DIBUJAR LA PANTALLA ----------

// Dibuja las 4 tarjetas de resumen.
function dibujarTarjetas(resumenes) {
    // Acumuladores.
    let alDia = 0;
    let moroso = 0;
    let incobrable = 0;
    // Sumamos el saldo de cada deuda según su tipo mostrado.
    resumenes.forEach((resumen) => {
        if (resumen.tipoMostrado === 'delinquent') moroso += resumen.saldo;
        else if (resumen.tipoMostrado === 'uncollectible') incobrable += resumen.saldo;
        else if (resumen.tipoMostrado === 'sale' || resumen.tipoMostrado === 'various') alDia += resumen.saldo;
    });
    // El total es la suma de las tres partes. Las deudas cobradas no suman.
    tarjetaTotal.textContent = formatearDinero(redondear(alDia + moroso + incobrable));
    tarjetaAlDia.textContent = formatearDinero(redondear(alDia));
    tarjetaMoroso.textContent = formatearDinero(redondear(moroso));
    tarjetaIncobrable.textContent = formatearDinero(redondear(incobrable));
}

// Dibuja los números de los botones de filtro.
function dibujarContadores(resumenes) {
    // Contamos cuántas deudas hay de cada tipo mostrado.
    const cantidades = { sale: 0, various: 0, delinquent: 0, uncollectible: 0, collected: 0 };
    resumenes.forEach((resumen) => { cantidades[resumen.tipoMostrado]++; });
    // "All" cuenta todas menos las cobradas.
    document.getElementById('count-all').textContent = resumenes.length - cantidades.collected;
    // Cada botón muestra su cantidad.
    Object.keys(cantidades).forEach((tipo) => {
        document.getElementById('count-' + tipo).textContent = cantidades[tipo];
    });
}

// Dice qué filtro eligió el usuario: "all", "sale", "delinquent", "uncollectible", "various" o "collected".
function leerFiltroElegido() {
    // Buscamos el botón de filtro que está marcado.
    const elegido = document.querySelector('input[name="debtor-filter"]:checked');
    // Si no hay ninguno marcado, mostramos todos.
    return elegido ? elegido.value : 'all';
}

// Dibuja la tabla de deudas, con el filtro y el buscador.
function dibujarTabla(resumenes) {
    // Cerramos el menú de tres puntos, porque las filas van a cambiar.
    cerrarMenuFila();
    // Si no hay ninguna deuda, mostramos un mensaje y terminamos.
    if (resumenes.length === 0) {
        // "colspan=6" hace que la celda ocupe las 6 columnas.
        cuerpoTabla.innerHTML = '<tr><td colspan="6" class="debtors-empty">No debtors yet</td></tr>';
        return;
    }
    // Leemos el filtro y el texto del buscador.
    const filtro = leerFiltroElegido();
    const busqueda = normalizarParaBuscar(limpiarTexto(campoBusqueda.value));
    // Nos quedamos con las deudas que cumplen el filtro y el buscador.
    const visibles = resumenes.filter((resumen) => {
        // "All" muestra todas menos las cobradas. Los otros filtros muestran su tipo.
        if (filtro === 'all' ? resumen.tipoMostrado === 'collected' : resumen.tipoMostrado !== filtro) return false;
        // El buscador revisa el nombre.
        return normalizarParaBuscar(resumen.deudor.nombre).includes(busqueda);
    });
    // Si ninguna cumple, mostramos otro mensaje y terminamos.
    if (visibles.length === 0) {
        cuerpoTabla.innerHTML = '<tr><td colspan="6" class="debtors-empty">No debtors match your filters</td></tr>';
        return;
    }
    // Orden de los grupos: morosas, al día, incobrables y cobradas.
    const ordenGrupo = { delinquent: 0, sale: 1, various: 1, uncollectible: 2, collected: 3 };
    // Ordenamos la lista.
    visibles.sort((a, b) => {
        // Primero decide el grupo.
        if (ordenGrupo[a.tipoMostrado] !== ordenGrupo[b.tipoMostrado]) return ordenGrupo[a.tipoMostrado] - ordenGrupo[b.tipoMostrado];
        // Dentro del grupo, decide la fecha límite. La más antigua o más cercana va primero.
        if (a.deudor.fechaLimite !== b.deudor.fechaLimite) return a.deudor.fechaLimite < b.deudor.fechaLimite ? -1 : 1;
        // Si empatan, orden alfabético por nombre.
        return a.deudor.nombre.localeCompare(b.deudor.nombre, 'es', { sensitivity: 'base' });
    });
    // Convertimos cada deuda en una fila de la tabla y las unimos.
    cuerpoTabla.innerHTML = visibles.map(crearFila).join('');
}

// Crea el HTML de una fila para una deuda.
function crearFila(resumen) {
    // Sacamos el deudor del resumen.
    const deudor = resumen.deudor;
    // Elegimos el color del avatar según el id.
    const colorAvatar = COLORES_AVATAR[deudor.id % COLORES_AVATAR.length];
    // Si la deuda está activa, mostramos "Collect" y los tres puntos. Si no, mostramos "View".
    const activa = resumen.tipoMostrado !== 'uncollectible' && resumen.tipoMostrado !== 'collected';
    const acciones = activa
        ? `<div class="debtor-row__actions">
                <button type="button" class="button button--small" data-action="collect">Collect</button>
                <button type="button" class="icon-button icon-button--small" data-action="more" aria-label="More options">
                    <span class="material-symbols-outlined">more_horiz</span>
                </button>
           </div>`
        : '<button type="button" class="text-link" data-action="view">View</button>';
    // Armamos la fila. Cada ${...} se reemplaza por su valor.
    return `
        <tr class="debtor-row debtor-row--${resumen.tipoMostrado}" data-id="${deudor.id}" data-type="${resumen.tipoMostrado}">
            <td>
                <div class="debtor">
                    <span class="debtor__avatar debtor__avatar--${colorAvatar}">${escaparHtml(obtenerIniciales(deudor.nombre))}</span>
                    <span class="debtor__name">${escaparHtml(deudor.nombre)}</span>
                </div>
            </td>
            <td><span class="debtor-type">${TEXTO_TIPO[resumen.tipoMostrado]}</span></td>
            <td class="debtor-row__original">${formatearDinero(deudor.monto)}</td>
            <td>
                <div class="balance">
                    <span class="balance__amount">${formatearDinero(resumen.saldo)}</span>
                    <span class="balance__bar"><span class="balance__fill" style="--fill: ${resumen.relleno}%;"></span></span>
                </div>
            </td>
            <td class="debtor-row__due">${resumen.textoVence}</td>
            <td class="debtor-row__action">${acciones}</td>
        </tr>`;
}

// Dibuja el panel "Debt status": la barra de colores y la leyenda.
function dibujarEstadoDeuda(resumenes) {
    // Sumamos el saldo de cada grupo.
    const montos = { current: 0, overdue: 0, uncollectible: 0 };
    resumenes.forEach((resumen) => {
        if (resumen.tipoMostrado === 'sale' || resumen.tipoMostrado === 'various') montos.current += resumen.saldo;
        if (resumen.tipoMostrado === 'delinquent') montos.overdue += resumen.saldo;
        if (resumen.tipoMostrado === 'uncollectible') montos.uncollectible += resumen.saldo;
    });
    // El total de los tres grupos.
    const total = redondear(montos.current + montos.overdue + montos.uncollectible);
    // Si el total es 0, la barra se pinta de gris.
    barraEstado.classList.toggle('debt-bar--empty', total === 0);
    // Dibujamos cada segmento y cada línea de la leyenda.
    Object.keys(montos).forEach((clave) => {
        // Monto y porcentaje de este grupo.
        const monto = redondear(montos[clave]);
        const porcentaje = total === 0 ? 0 : Math.round((monto / total) * 100);
        // Segmento de la barra: su tamaño es su monto. Si es 0, lo escondemos.
        const segmento = barraEstado.querySelector('.debt-bar__segment--' + clave);
        segmento.style.setProperty('--size', monto);
        segmento.hidden = monto === 0;
        // Línea de la leyenda: monto y porcentaje.
        const linea = leyendaEstado.querySelector('[data-key="' + clave + '"]');
        linea.querySelector('.debt-legend__amount').textContent = formatearDinero(monto);
        linea.querySelector('.debt-legend__percent').textContent = porcentaje + '%';
    });
}

// Devuelve las deudas que aún no vencieron, de la fecha más cercana a la más lejana.
function obtenerProximosCobros(resumenes) {
    return resumenes
        .filter((resumen) => resumen.tipoMostrado === 'sale' || resumen.tipoMostrado === 'various')
        .sort((a, b) => {
            // Primero decide la fecha límite. Con la misma fecha, decide el id.
            if (a.deudor.fechaLimite !== b.deudor.fechaLimite) return a.deudor.fechaLimite < b.deudor.fechaLimite ? -1 : 1;
            return a.deudor.id - b.deudor.id;
        });
}

// Crea el HTML de un cobro futuro. Lo usan el panel y el modal del calendario.
function crearItemProximo(resumen) {
    // Días que faltan para la fecha límite.
    const dias = diasEntre(fechaDeHoy(), resumen.deudor.fechaLimite);
    // Texto de la fecha: "18/10 · In 6 days" o "18/10 · Today".
    const textoFecha = formatearFecha(resumen.deudor.fechaLimite, true) + ' · ' + (dias === 0 ? 'Today' : 'In ' + textoDias(dias));
    // Armamos el elemento.
    return `
        <li class="upcoming-item" data-id="${resumen.deudor.id}">
            <span class="upcoming-item__icon"><span class="material-symbols-outlined">calendar_month</span></span>
            <div class="upcoming-item__text">
                <p class="upcoming-item__name">${escaparHtml(resumen.deudor.nombre)}</p>
                <p class="upcoming-item__date">${textoFecha}</p>
            </div>
            <span class="upcoming-item__amount">${formatearDinero(resumen.saldo)}</span>
        </li>`;
}

// Dibuja el panel "Upcoming collections" con los próximos 3 cobros.
function dibujarProximos(resumenes) {
    // Tomamos solo los primeros 3.
    const proximos = obtenerProximosCobros(resumenes).slice(0, CANTIDAD_PROXIMOS);
    // Si no hay ninguno, mostramos un mensaje.
    if (proximos.length === 0) {
        listaProximos.innerHTML = '<li class="upcoming-empty">No upcoming collections</li>';
        return;
    }
    // Dibujamos un elemento por cobro.
    listaProximos.innerHTML = proximos.map(crearItemProximo).join('');
}

// Dibuja todo de una vez. La usamos después de cada cambio.
function dibujarTodo() {
    // Calculamos el resumen de todas las deudas una sola vez.
    const resumenes = resumirTodos();
    dibujarTarjetas(resumenes);
    dibujarContadores(resumenes);
    dibujarTabla(resumenes);
    dibujarEstadoDeuda(resumenes);
    dibujarProximos(resumenes);
    // Si el modal "View" está abierto, también lo actualizamos.
    if (modalDetalle.hasAttribute('open')) llenarDetalle();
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

// ---------- 8. FILTROS Y BUSCADOR ----------

// Cada vez que cambia un botón de filtro o el buscador, dibujamos la tabla de nuevo.
grupoFiltros.addEventListener('change', () => dibujarTabla(resumirTodos()));
campoBusqueda.addEventListener('input', () => dibujarTabla(resumirTodos()));

// ---------- 9. DEUDOR NUEVO Y EDITAR ----------

// Abre el modal. Si recibe un deudor, lo edita. Si recibe null, crea uno nuevo.
function abrirModalDeudor(deudor) {
    // Guardamos el id del deudor que se edita. Si es nuevo, guardamos null.
    idEnEdicion = deudor ? deudor.id : null;
    // Vaciamos todos los campos y los errores.
    formularioDeudor.reset();
    ocultarError(errorDeudor);
    // Si estamos editando, llenamos los campos con los datos del deudor.
    if (deudor) {
        tituloModalDeudor.textContent = 'Edit debtor';
        botonGuardarDeudor.textContent = 'Save changes';
        // Marcamos el botón de tipo que corresponde.
        if (deudor.tipo === 'sale') botonVenta.checked = true;
        else botonVarios.checked = true;
        campoNombre.value = deudor.nombre;
        campoMonto.value = deudor.monto;
        campoLimite.value = deudor.fechaLimite;
        campoNota.value = deudor.nota;
    } else {
        // Si el deudor es nuevo, dejamos los textos de "deudor nuevo".
        tituloModalDeudor.textContent = 'New debtor';
        botonGuardarDeudor.textContent = 'Save debtor';
    }
    // Mostramos el modal.
    modalDeudor.showModal();
    // Ponemos el cursor en el campo del nombre.
    campoNombre.focus();
}

// Al presionar "New debtor", abrimos el modal vacío.
botonDeudorNuevo.addEventListener('click', () => abrirModalDeudor(null));

// Al presionar "Cancel", cerramos el modal sin guardar.
botonCancelarDeudor.addEventListener('click', () => modalDeudor.close());

// Al enviar el formulario, validamos y guardamos el deudor.
formularioDeudor.addEventListener('submit', async (evento) => {
    // Evitamos que la página se recargue.
    evento.preventDefault();
    // Leemos los campos y los limpiamos.
    const tipo = botonVenta.checked ? 'sale' : 'various';
    const nombre = limpiarTexto(campoNombre.value);
    const nota = limpiarTexto(campoNota.value);
    // Revisamos cada campo. Si algo está mal, mostramos el error y terminamos.
    if (nombre === '') return mostrarError(errorDeudor, 'Write a name.');
    if (!esMontoValido(campoMonto.value)) return mostrarError(errorDeudor, 'Amount must be more than 0, with up to 2 decimals.');
    if (!esFechaValida(campoLimite.value)) return mostrarError(errorDeudor, 'Choose a valid due date.');
    // Si idEnEdicion es null, creamos un deudor. Si no, cambiamos el deudor existente.
    if (idEnEdicion === null) {
        // Armamos la deuda nueva y la agregamos a la lista.
        datos.deudores.push({
            id: siguienteId(datos.deudores),
            nombre: nombre,
            tipo: tipo,
            monto: Number(campoMonto.value),
            fechaLimite: campoLimite.value,
            nota: nota,
            fechaAlta: fechaDeHoy(),
            // "baja" guarda la fecha en que se dio de baja. Vale null si no se dio de baja.
            baja: null
        });
    } else {
        // Buscamos el deudor que se está editando.
        const deudor = buscarDeudor(idEnEdicion);
        // Si ya no existe, avisamos y terminamos.
        if (!deudor) return mostrarError(errorDeudor, 'That debtor no longer exists.');
        // El monto no puede quedar por debajo de lo ya cobrado.
        const cobrado = resumirDeudor(deudor).cobrado;
        if (Number(campoMonto.value) < cobrado) {
            return mostrarError(errorDeudor, 'The amount cannot be less than what was already collected (' + formatearDinero(cobrado) + ').');
        }
        // Cambiamos sus datos.
        deudor.nombre = nombre;
        deudor.tipo = tipo;
        deudor.monto = Number(campoMonto.value);
        deudor.fechaLimite = campoLimite.value;
        deudor.nota = nota;
    }
    // Guardamos en el archivo.
    const salioBien = await guardar();
    // Si falló, avisamos y dejamos el modal abierto.
    if (!salioBien) return mostrarError(errorDeudor, 'Could not save. Please try again.');
    // Cerramos el modal y dibujamos todo de nuevo.
    modalDeudor.close();
    dibujarTodo();
});

// ---------- 10. MENÚ DE TRES PUNTOS ----------

// Abre el menú debajo del botón que se presionó.
function abrirMenuFila(boton, id) {
    // Si el menú ya estaba abierto para este deudor, lo cerramos.
    if (!menuFila.hidden && idDelMenu === id) {
        cerrarMenuFila();
        return;
    }
    // Guardamos el deudor del menú.
    idDelMenu = id;
    // Hacemos visible el menú. Primero visible, para poder medir su ancho.
    menuFila.hidden = false;
    // Medimos dónde está el botón en la pantalla.
    const caja = boton.getBoundingClientRect();
    // Ponemos el menú justo debajo del botón, con el borde derecho alineado.
    menuFila.style.top = (caja.bottom + 4) + 'px';
    menuFila.style.left = (caja.right - menuFila.offsetWidth) + 'px';
}

// Cierra el menú de tres puntos.
function cerrarMenuFila() {
    // Escondemos el menú.
    menuFila.hidden = true;
    // Olvidamos el deudor del menú.
    idDelMenu = null;
}

// Escuchamos los clics en toda la tabla.
cuerpoTabla.addEventListener('click', (evento) => {
    // Buscamos si el clic fue sobre un botón de la fila.
    const boton = evento.target.closest('button[data-action]');
    // Si no fue sobre un botón, no hacemos nada.
    if (!boton) return;
    // Leemos el id del deudor de esa fila.
    const id = Number(boton.closest('tr').dataset.id);
    // Tres puntos: abrimos el menú.
    if (boton.dataset.action === 'more') abrirMenuFila(boton, id);
    // View: abrimos el detalle.
    if (boton.dataset.action === 'view') abrirModalDetalle(id);
    // Collect: abrimos el modal de cobro con esta deuda elegida.
    if (boton.dataset.action === 'collect') abrirModalCobro(id);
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

// Cerramos el menú si la página de la tabla se desplaza.
document.getElementById('debtors-content').addEventListener('scroll', cerrarMenuFila);

// Al presionar "View details" en el menú, abrimos el detalle de la deuda.
botonVerDetalle.addEventListener('click', () => {
    // Guardamos el id antes de cerrar el menú, porque cerrarlo borra ese dato.
    const id = idDelMenu;
    // Cerramos el menú y abrimos el detalle.
    cerrarMenuFila();
    abrirModalDetalle(id);
});

// Al presionar "Edit" en el menú, abrimos el modal con los datos de la deuda.
botonEditar.addEventListener('click', () => {
    // Guardamos el id antes de cerrar el menú, porque cerrarlo borra ese dato.
    const id = idDelMenu;
    // Cerramos el menú.
    cerrarMenuFila();
    // Buscamos el deudor. Si existe, abrimos el modal para editarlo.
    const deudor = buscarDeudor(id);
    if (deudor) abrirModalDeudor(deudor);
});

// Al presionar "Mark as uncollectible", preguntamos y damos de baja la deuda.
botonBaja.addEventListener('click', async () => {
    // Guardamos el id antes de cerrar el menú.
    const id = idDelMenu;
    // Cerramos el menú.
    cerrarMenuFila();
    // Buscamos el deudor. Si no existe, terminamos.
    const deudor = buscarDeudor(id);
    if (!deudor) return;
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion('Mark "' + deudor.nombre + '" (' + formatearDinero(resumirDeudor(deudor).saldo) + ') as uncollectible?');
    // Si dijo que no, terminamos.
    if (!acepto) return;
    // Anotamos la fecha de hoy como fecha de baja.
    deudor.baja = fechaDeHoy();
    // Guardamos en el archivo. Si falla, avisamos.
    if (!(await guardar())) return mostrarAviso('Could not save. Please try again.');
    // Dibujamos todo de nuevo.
    dibujarTodo();
});

// Borra una deuda con todos sus cobros. Pregunta antes de borrar.
async function eliminarDeudor(id) {
    // Buscamos el deudor. Si no existe, terminamos.
    const deudor = buscarDeudor(id);
    if (!deudor) return false;
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion('Delete the debt of "' + deudor.nombre + '"? Its collections will be deleted too.');
    // Si dijo que no, terminamos.
    if (!acepto) return false;
    // Borramos el deudor y sus cobros.
    datos.deudores = datos.deudores.filter((d) => d.id !== id);
    datos.cobrosDeudores = datos.cobrosDeudores.filter((c) => c.deudorId !== id);
    // Los movimientos que se crearon desde este deudor se conservan como movimientos normales.
    (datos.movimientos || []).forEach((movimiento) => {
        if (movimiento.origen && movimiento.origen.deudorId === id) movimiento.origen = null;
    });
    // Guardamos en el archivo. Si falla, avisamos.
    if (!(await guardar())) {
        mostrarAviso('Could not save. Please try again.');
        return false;
    }
    // Dibujamos todo de nuevo.
    dibujarTodo();
    return true;
}

// Al presionar "Delete" en el menú, borramos la deuda.
botonEliminar.addEventListener('click', () => {
    // Guardamos el id antes de cerrar el menú.
    const id = idDelMenu;
    // Cerramos el menú y borramos.
    cerrarMenuFila();
    eliminarDeudor(id);
});

// ---------- 11. MODAL "VIEW" ----------

// Llena el modal "View" con los datos de la deuda (idVista). Si la deuda ya no existe, no hace nada.
function llenarDetalle() {
    // Buscamos el deudor. Si no existe, terminamos.
    const deudor = buscarDeudor(idVista);
    if (!deudor) return;
    // Calculamos el resumen de la deuda.
    const resumen = resumirDeudor(deudor);
    // Escribimos los datos en el modal.
    detalleNombre.textContent = deudor.nombre;
    detalleTipo.textContent = TEXTO_TIPO[resumen.tipoMostrado];
    detalleOriginal.textContent = formatearDinero(deudor.monto);
    detalleCobrado.textContent = formatearDinero(resumen.cobrado);
    detalleSaldo.textContent = formatearDinero(resumen.saldo);
    detalleVence.textContent = resumen.tipoMostrado === 'collected' || resumen.tipoMostrado === 'uncollectible'
        ? resumen.textoVence + ' (due date: ' + formatearFecha(deudor.fechaLimite, false) + ')'
        : resumen.textoVence;
    detalleNota.textContent = deudor.nota === '' ? '—' : deudor.nota;
    // El botón "Mark as collectible again" solo aparece en las deudas dadas de baja.
    botonReactivar.hidden = resumen.tipoMostrado !== 'uncollectible';
    // Lista de cobros de esta deuda, del más nuevo al más viejo.
    const cobros = datos.cobrosDeudores
        .filter((cobro) => cobro.deudorId === deudor.id)
        .sort((a, b) => {
            // Primero decide la fecha. Con la misma fecha, decide el id.
            if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
            return b.id - a.id;
        });
    // Si no hay cobros, mostramos un mensaje.
    if (cobros.length === 0) {
        listaCobros.innerHTML = '<li class="collection-list__empty">No collections yet</li>';
        return;
    }
    // Un elemento por cobro. La papelera borra el cobro.
    listaCobros.innerHTML = cobros.map((cobro) => `
        <li class="collection-item">
            <div class="collection-item__text">
                <p class="collection-item__title">${formatearFecha(cobro.fecha, false)}</p>
                <p class="collection-item__subtitle">${MEDIOS_DE_PAGO[cobro.medioPago] || ''}</p>
            </div>
            <span class="collection-item__amount">${formatearDinero(cobro.monto)}</span>
            <button type="button" class="icon-button icon-button--small" data-collection-id="${cobro.id}" aria-label="Delete collection">
                <span class="material-symbols-outlined">delete</span>
            </button>
        </li>`).join('');
}

// Abre el modal con el detalle de una deuda.
function abrirModalDetalle(id) {
    // Si el deudor no existe, terminamos.
    if (!buscarDeudor(id)) return;
    // Guardamos el id para los botones del modal.
    idVista = id;
    // Llenamos el modal y lo mostramos.
    llenarDetalle();
    modalDetalle.showModal();
}

// Al presionar "Close", cerramos el modal.
botonCerrarDetalle.addEventListener('click', () => modalDetalle.close());

// Al presionar "Mark as collectible again", quitamos la baja.
botonReactivar.addEventListener('click', async () => {
    // Buscamos el deudor. Si no existe, terminamos.
    const deudor = buscarDeudor(idVista);
    if (!deudor) return;
    // Quitamos la fecha de baja.
    deudor.baja = null;
    // Guardamos en el archivo. Si falla, avisamos.
    if (!(await guardar())) return mostrarAviso('Could not save. Please try again.');
    // Cerramos el modal y dibujamos todo de nuevo.
    modalDetalle.close();
    dibujarTodo();
});

// Al presionar "Delete", borramos la deuda.
botonBorrarDetalle.addEventListener('click', async () => {
    // Si se borró, cerramos el modal.
    if (await eliminarDeudor(idVista)) modalDetalle.close();
});

// ---------- 12. CALENDARIO ----------

// Al presionar "View calendar", mostramos todos los cobros futuros agrupados por mes.
enlaceCalendario.addEventListener('click', () => {
    // Buscamos todas las deudas que aún no vencieron.
    const proximos = obtenerProximosCobros(resumirTodos());
    // Si no hay ninguna, mostramos un mensaje.
    if (proximos.length === 0) {
        cuerpoCalendario.innerHTML = '<p class="upcoming-empty">No upcoming collections</p>';
    } else {
        // Agrupamos por mes. "meses" guarda cada mes con su lista de cobros.
        const meses = {};
        proximos.forEach((resumen) => {
            // La clave del mes son los primeros 7 caracteres: "2026-10".
            const clave = resumen.deudor.fechaLimite.slice(0, 7);
            // Si el mes no existe todavía, lo creamos vacío. Luego agregamos el cobro.
            meses[clave] = meses[clave] || [];
            meses[clave].push(resumen);
        });
        // Dibujamos un título y una lista por mes. Las claves ya vienen en orden de fecha.
        cuerpoCalendario.innerHTML = Object.keys(meses).map((clave) => {
            // Convertimos "2026-10" en "October 2026".
            const partes = clave.split('-').map(Number);
            const titulo = new Date(Date.UTC(partes[0], partes[1] - 1, 1))
                .toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
            // Total que se espera cobrar en ese mes.
            const total = redondear(meses[clave].reduce((suma, r) => suma + r.saldo, 0));
            // Armamos el bloque del mes.
            return `
                <section class="calendar-month">
                    <h4 class="calendar-month__title">${titulo}<span>${formatearDinero(total)}</span></h4>
                    <ul class="upcoming-list">${meses[clave].map(crearItemProximo).join('')}</ul>
                </section>`;
        }).join('');
    }
    // Mostramos el modal.
    modalCalendario.showModal();
});

// Al presionar "Close", cerramos el modal.
botonCerrarCalendario.addEventListener('click', () => modalCalendario.close());

// ---------- 13. COBROS ----------

// Devuelve la categoría de Movimientos para los cobros. Si no existe, la crea.
function obtenerCategoriaDeCobros() {
    // Primero buscamos la categoría que usamos antes, por su id. Así sigue valiendo aunque la renombren.
    let categoria = datos.categoriasMovimientos.find((c) => c.id === datos.ajustes.categoriaCobrosId);
    // Si existe, la usamos.
    if (categoria) return categoria;
    // Si no, buscamos una categoría con el nombre "Collections" (sin distinguir mayúsculas).
    categoria = datos.categoriasMovimientos.find((c) => c.nombre.toLowerCase() === NOMBRE_CATEGORIA_COBROS.toLowerCase());
    // Si tampoco existe, la creamos con un id nuevo y un color de la lista.
    if (!categoria) {
        const id = siguienteId(datos.categoriasMovimientos);
        categoria = { id: id, nombre: NOMBRE_CATEGORIA_COBROS, color: COLORES_CATEGORIA[(id - 1) % COLORES_CATEGORIA.length] };
        datos.categoriasMovimientos.push(categoria);
    }
    // Recordamos el id de esta categoría para la próxima vez.
    datos.ajustes.categoriaCobrosId = categoria.id;
    // Devolvemos la categoría.
    return categoria;
}

// Devuelve las deudas que se pueden cobrar (con saldo y sin baja), ordenadas por nombre.
function deudasCobrables() {
    return resumirTodos()
        .filter((resumen) => ['sale', 'various', 'delinquent'].includes(resumen.tipoMostrado))
        .sort((a, b) => {
            // Primero decide el nombre. Con el mismo nombre, decide la fecha límite.
            const porNombre = a.deudor.nombre.localeCompare(b.deudor.nombre, 'es', { sensitivity: 'base' });
            if (porNombre !== 0) return porNombre;
            return a.deudor.fechaLimite < b.deudor.fechaLimite ? -1 : 1;
        });
}

// Pone en el campo del monto todo el saldo de la deuda elegida.
function actualizarMontoCobro() {
    // Buscamos la deuda elegida en la lista y calculamos su saldo.
    const deudor = buscarDeudor(Number(campoCobroDeudor.value));
    if (!deudor) return;
    const saldo = resumirDeudor(deudor).saldo;
    // El monto empieza con todo el saldo. El usuario lo puede bajar para un cobro parcial.
    campoCobroMonto.value = saldo;
    // Mostramos el saldo debajo del campo.
    textoSaldoCobro.textContent = 'Pending balance: ' + formatearDinero(saldo);
}

// Abre el modal de cobro. Si recibe un id, esa deuda aparece elegida. Si recibe null, se elige en la lista.
function abrirModalCobro(idElegido) {
    // Buscamos las deudas que se pueden cobrar.
    const cobrables = deudasCobrables();
    // Si no hay ninguna, avisamos y terminamos.
    if (cobrables.length === 0) return mostrarAviso('No debt is pending collection.');
    // Si la deuda recibida no se puede cobrar, avisamos y terminamos.
    if (idElegido !== null && !cobrables.some((resumen) => resumen.deudor.id === idElegido)) {
        return mostrarAviso('This debt cannot be collected.');
    }
    // Vaciamos todos los campos y los errores.
    formularioCobro.reset();
    ocultarError(errorCobro);
    // Llenamos la lista de deudas: nombre, saldo y fecha límite.
    campoCobroDeudor.innerHTML = cobrables.map((resumen) =>
        `<option value="${resumen.deudor.id}">${escaparHtml(resumen.deudor.nombre)} - ${formatearDinero(resumen.saldo)} (due ${formatearFecha(resumen.deudor.fechaLimite, true)})</option>`
    ).join('');
    // Si venimos de una fila, elegimos esa deuda.
    if (idElegido !== null) campoCobroDeudor.value = String(idElegido);
    // La fecha empieza con hoy y el medio de pago con "Cash".
    campoCobroFecha.value = fechaDeHoy();
    campoCobroMedio.value = 'cash';
    // Ponemos el monto con todo el saldo.
    actualizarMontoCobro();
    // Mostramos el modal.
    modalCobro.showModal();
    // Ponemos el cursor en el monto y seleccionamos el número.
    campoCobroMonto.focus();
    campoCobroMonto.select();
}

// Botón de arriba: la deuda se elige en el modal.
botonCobroGeneral.addEventListener('click', () => abrirModalCobro(null));

// Si el usuario cambia de deuda, el monto vuelve a ser todo el saldo de esa deuda.
campoCobroDeudor.addEventListener('change', actualizarMontoCobro);

// Al presionar "Cancel", cerramos el modal sin guardar.
botonCancelarCobro.addEventListener('click', () => modalCobro.close());

// Al enviar el formulario, validamos y guardamos el cobro.
formularioCobro.addEventListener('submit', async (evento) => {
    // Evitamos que la página se recargue.
    evento.preventDefault();
    // Buscamos la deuda elegida. Si no existe, avisamos y terminamos.
    const deudor = buscarDeudor(Number(campoCobroDeudor.value));
    if (!deudor) return mostrarError(errorCobro, 'Choose a debt.');
    // Calculamos el saldo actual y revisamos que se pueda cobrar.
    const resumen = resumirDeudor(deudor);
    if (!['sale', 'various', 'delinquent'].includes(resumen.tipoMostrado)) return mostrarError(errorCobro, 'This debt cannot be collected.');
    // Revisamos cada campo. Si algo está mal, mostramos el error y terminamos.
    if (!esFechaValida(campoCobroFecha.value)) return mostrarError(errorCobro, 'Choose a valid date.');
    if (!esMontoValido(campoCobroMonto.value)) return mostrarError(errorCobro, 'Amount must be more than 0, with up to 2 decimals.');
    if (Number(campoCobroMonto.value) > resumen.saldo) return mostrarError(errorCobro, 'The amount cannot be more than the pending balance (' + formatearDinero(resumen.saldo) + ').');
    if (!MEDIOS_DE_PAGO[campoCobroMedio.value]) return mostrarError(errorCobro, 'Choose a payment method.');
    // Leemos los valores ya revisados.
    const monto = Number(campoCobroMonto.value);
    const fecha = campoCobroFecha.value;
    const medio = campoCobroMedio.value;
    // Buscamos la categoría de cobros. Si no existe, se crea.
    const categoriaCobros = obtenerCategoriaDeCobros();
    // Calculamos los ids nuevos del cobro y del movimiento.
    const idCobro = siguienteId(datos.cobrosDeudores);
    const idMovimiento = siguienteId(datos.movimientos);
    // Guardamos el cobro. Lo unimos con su movimiento mediante "movimientoId".
    datos.cobrosDeudores.push({
        id: idCobro,
        deudorId: deudor.id,
        fecha: fecha,
        monto: monto,
        medioPago: medio,
        movimientoId: idMovimiento
    });
    // Creamos el ingreso en Movimientos. "origen" dice que viene de Deudores.
    datos.movimientos.push({
        id: idMovimiento,
        tipo: 'income',
        fecha: fecha,
        descripcion: 'Collection from ' + deudor.nombre,
        categoriaId: categoriaCobros.id,
        medioPago: medio,
        monto: monto,
        origen: { tipo: 'debtor-collection', deudorId: deudor.id, cobroId: idCobro }
    });
    // Guardamos en el archivo.
    const salioBien = await guardar();
    // Si falló, avisamos y dejamos el modal abierto.
    if (!salioBien) return mostrarError(errorCobro, 'Could not save. Please try again.');
    // Cerramos el modal y dibujamos todo de nuevo.
    modalCobro.close();
    dibujarTodo();
    // Avisamos. Si la deuda quedó en 0, lo decimos.
    const completo = redondear(resumen.saldo - monto) === 0;
    mostrarAviso('Collection of ' + formatearDinero(monto) + ' registered' + (completo ? '. The debt is fully collected.' : '.') + ' It was added to Movements.');
});

// Borra un cobro y el ingreso que se creó en Movimientos.
async function eliminarCobro(id) {
    // Buscamos el cobro. Si no existe, terminamos.
    const cobro = datos.cobrosDeudores.find((c) => c.id === id);
    if (!cobro) return;
    // Armamos la pregunta con el monto y la fecha.
    const mensaje = 'Delete this collection of ' + formatearDinero(cobro.monto) + ' (' + formatearFecha(cobro.fecha, false) + ')? The income created in Movements will also be deleted.';
    // Preguntamos y esperamos la respuesta.
    const acepto = await pedirConfirmacion(mensaje);
    // Si dijo que no, terminamos.
    if (!acepto) return;
    // Quitamos el cobro de la lista.
    datos.cobrosDeudores = datos.cobrosDeudores.filter((c) => c.id !== id);
    // Quitamos el ingreso unido a este cobro.
    datos.movimientos = datos.movimientos.filter((m) =>
        m.id !== cobro.movimientoId && !(m.origen && m.origen.tipo === 'debtor-collection' && m.origen.cobroId === id));
    // Guardamos en el archivo. Si falla, avisamos.
    if (!(await guardar())) return mostrarAviso('Could not save. Please try again.');
    // Dibujamos todo de nuevo. Eso también actualiza el modal "View".
    dibujarTodo();
}

// Al presionar la papelera de un cobro del modal "View", lo borramos.
listaCobros.addEventListener('click', (evento) => {
    // Buscamos si el clic fue sobre una papelera.
    const boton = evento.target.closest('button[data-collection-id]');
    // Si fue sobre una papelera, borramos ese cobro.
    if (boton) eliminarCobro(Number(boton.dataset.collectionId));
});

// ---------- 14. INICIO ----------

// Esta función se ejecuta cuando la página termina de cargar.
async function iniciar() {
    // Si falta el puente de main.js, avisamos en la tabla.
    if (!window.veyro) {
        cuerpoTabla.innerHTML = '<tr><td colspan="6" class="debtors-empty">Could not connect to the data file.</td></tr>';
        return;
    }
    // Leemos los datos guardados.
    await cargarDatos();
    // Dibujamos la pantalla.
    dibujarTodo();
}

// Ejecutamos la función de inicio.
iniciar();
