// ============================================================
// INICIO - Resumen de Movimientos, Inventario, Proveedores y Deudores
// ============================================================

// ---------- 1. DATOS ----------

// "datos" guarda todo lo que viene del archivo. Empieza vacío.
let datos = null;

// Mes que se está viendo, como texto "2026-10". Empieza en el mes actual.
let mesElegido = null;

// Primer mes que se puede ver. Más atrás no hay datos.
let mesMinimo = null;

// Cantidad de días hacia adelante que cuenta como "vence pronto".
const DIAS_PRONTO = 7;

// Cantidad de meses que muestra el gráfico de barras.
const MESES_DEL_GRAFICO = 6;

// Cantidad de movimientos que muestra la tabla "Latest movements".
const CANTIDAD_MOVIMIENTOS = 5;

// Cantidad de categorías que muestra la dona antes de agrupar el resto en "Others".
const CATEGORIAS_DE_LA_DONA = 5;

// Páginas a las que se puede ir. Las rutas parten desde index.html.
const RUTAS = {
    'go-inventory': 'pages/inventory/inventory.html',
    'go-debtors': 'pages/debtors/debtors.html',
    'go-suppliers': 'pages/supliers/supliers.html',
    'load-sales': 'pages/movement/movement.html#new-income',
    'go-movements': 'pages/movement/movement.html',
    'new-movement': 'pages/movement/movement.html#new'
};

// ---------- 2. ELEMENTOS DE LA PÁGINA ----------
// Buscamos cada elemento por su "id" y lo guardamos con un nombre fácil.

// Cabecera: flechas de mes, nombre del mes y botón de movimiento nuevo.
const botonAnterior = document.getElementById('previous-month');
const botonSiguiente = document.getElementById('next-month');
const etiquetaMes = document.getElementById('current-month');
const subtitulo = document.getElementById('header-subtitle');
const botonMovimientoNuevo = document.getElementById('register-new-movement');

// Tarjetas de resumen.
const montoIngresos = document.getElementById('home-income');
const cambioIngresos = document.getElementById('home-income-change');
const mesIngresos = document.getElementById('home-income-vs');
const montoEgresos = document.getElementById('home-expense');
const cambioEgresos = document.getElementById('home-expense-change');
const mesEgresos = document.getElementById('home-expense-vs');
const montoBalance = document.getElementById('home-balance');
const cambioBalance = document.getElementById('home-balance-change');
const mesBalance = document.getElementById('home-balance-vs');
const montoPorCobrar = document.getElementById('home-to-charge');
const montoPorPagar = document.getElementById('home-to-pay');

// Gráfico de barras.
const ejeY = document.getElementById('chart-y');
const gruposDelGrafico = document.getElementById('chart-groups');

// Dona de egresos.
const dona = document.getElementById('expenses-donut');
const textoMesDona = document.getElementById('expenses-month');
const totalDona = document.getElementById('expenses-total');
const leyendaDona = document.getElementById('expenses-legend');

// Tabla de últimos movimientos.
const cuerpoMovimientos = document.getElementById('movements-body');
const botonVerTodos = document.getElementById('see-all-movements');

// Lista "Needs attention".
const listaAtencion = document.getElementById('attention-list');
const contadorAtencion = document.getElementById('attention-count');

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

// Redondea un número a 2 decimales. Evita errores como 0.1 + 0.2 = 0.30000000000000004.
function redondear(numero) {
    return Math.round(numero * 100) / 100;
}

// Convierte un número en dinero: 98400 queda "$ 98.400". Con centavos: "$ 1.250,50".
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

// Escribe un número con hasta 2 decimales, sin ceros de más: 1.5 queda "1,5".
function recortarDecimales(numero) {
    return numero.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// Convierte un número en un texto corto: 1840000 queda "1,84 M", 250000 queda "250 mil".
function formatearCompacto(numero, conSimbolo) {
    // Empezamos con un texto vacío.
    let texto = '';
    // Millones.
    if (numero >= 1000000) texto = recortarDecimales(numero / 1000000) + ' M';
    // Miles.
    else if (numero >= 1000) texto = recortarDecimales(numero / 1000) + ' mil';
    // Menos de mil: mostramos el número tal cual.
    else texto = recortarDecimales(numero);
    // Si piden el símbolo de pesos, lo agregamos adelante.
    return (conSimbolo ? '$ ' : '') + texto;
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

// Convierte "2026-10-12" en "12/10".
function formatearDiaMes(fechaIso) {
    const partes = fechaIso.split('-');
    return partes[2] + '/' + partes[1];
}

// Devuelve el mes de una fecha: "2026-10-12" da "2026-10".
function claveDeMes(fechaIso) {
    return fechaIso.slice(0, 7);
}

// Suma meses a un mes: sumarMeses("2026-10", -1) da "2026-09". Sirve también con números mayores.
function sumarMeses(clave, cantidad) {
    // Separamos el año y el mes.
    const partes = clave.split('-').map(Number);
    // Contamos los meses desde el año 0. El mes va de 0 a 11 en esta cuenta.
    const total = partes[0] * 12 + (partes[1] - 1) + cantidad;
    // Volvemos a separar en año y mes.
    const anio = Math.floor(total / 12);
    const mes = (total % 12) + 1;
    // Armamos el texto "año-mes" con dos dígitos para el mes.
    return anio + '-' + String(mes).padStart(2, '0');
}

// Devuelve el nombre de un mes en inglés. Con "corto" en true da "Oct". Si no, "October".
function nombreDeMes(clave, corto) {
    // Separamos el año y el mes.
    const partes = clave.split('-').map(Number);
    // Creamos una fecha del día 1 de ese mes y le pedimos el nombre del mes.
    return new Date(Date.UTC(partes[0], partes[1] - 1, 1))
        .toLocaleString('en-US', { month: corto ? 'short' : 'long', timeZone: 'UTC' });
}

// Escribe una lista con comas y "and": "A", "A and B", "A, B and C", "A, B, C and 2 more".
function formatearLista(nombres) {
    // Con 3 o menos nombres, los mostramos todos.
    if (nombres.length === 1) return nombres[0];
    if (nombres.length === 2) return nombres[0] + ' and ' + nombres[1];
    if (nombres.length === 3) return nombres[0] + ', ' + nombres[1] + ' and ' + nombres[2];
    // Con más de 3, mostramos 3 y contamos el resto.
    return nombres.slice(0, 3).join(', ') + ' and ' + (nombres.length - 3) + ' more';
}

// Escribe "1 day" o "5 days" según la cantidad.
function textoDias(cantidad) {
    return cantidad + (cantidad === 1 ? ' day' : ' days');
}

// Va a otra página. "ruta" parte desde index.html.
function irA(ruta) {
    window.location.href = ruta;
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
        // Avisamos que falló.
        return false;
    }
}

// Lee el archivo y prepara "datos".
async function cargarDatos() {
    // Pedimos los datos a main.js.
    datos = await window.veyro.leerDatos();
    // Si falta alguna lista, la creamos vacía. Esta página solo lee las listas, no las cambia.
    datos.movimientos = datos.movimientos || [];
    datos.categoriasMovimientos = datos.categoriasMovimientos || [];
    datos.productos = datos.productos || [];
    datos.proveedores = datos.proveedores || [];
    datos.comprasProveedores = datos.comprasProveedores || [];
    datos.pagosProveedores = datos.pagosProveedores || [];
    datos.deudores = datos.deudores || [];
    datos.cobrosDeudores = datos.cobrosDeudores || [];
    datos.ajustes = datos.ajustes || {};
}

// ---------- 5. CÁLCULOS ----------

// Suma los ingresos y los egresos de un mes.
function totalesDelMes(clave) {
    // Acumuladores.
    let ingresos = 0;
    let egresos = 0;
    // Recorremos todos los movimientos.
    datos.movimientos.forEach((movimiento) => {
        // Si el movimiento no es de este mes, lo ignoramos.
        if (claveDeMes(movimiento.fecha) !== clave) return;
        // Sumamos según el tipo.
        if (movimiento.tipo === 'income') ingresos += movimiento.monto;
        else egresos += movimiento.monto;
    });
    // Devolvemos los dos totales, redondeados.
    return { ingresos: redondear(ingresos), egresos: redondear(egresos) };
}

// Calcula el porcentaje de cambio contra el mes anterior. Si no hay base, devuelve una raya.
function formatearVariacion(actual, anterior) {
    // Sin un mes anterior con valor mayor que 0, no se puede calcular.
    if (anterior <= 0) return '—';
    // Porcentaje de cambio, redondeado a 1 decimal.
    const porcentaje = Math.round(((actual - anterior) / anterior) * 1000) / 10;
    // Escribimos el número sin signo, con coma decimal.
    const texto = Math.abs(porcentaje).toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    // Agregamos el signo: "+" si subió, "-" si bajó y nada si no cambió.
    const signo = porcentaje > 0 ? '+' : (porcentaje < 0 ? '-' : '');
    return signo + texto + '%';
}

// Calcula la deuda de un proveedor: cuánto se le debe y qué compras siguen impagas.
function calcularDeudaProveedor(proveedorId) {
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
        if (pendiente > 0) impagas.push({ fechaLimite: compra.fechaLimite, pendiente: pendiente });
    });
    // La deuda total es la suma de lo pendiente de cada compra impaga.
    const deuda = redondear(impagas.reduce((suma, item) => suma + item.pendiente, 0));
    // La próxima fecha límite es la de la primera compra impaga. Si no hay deuda, vale null.
    const proximaFecha = impagas.length > 0 ? impagas[0].fechaLimite : null;
    // Devolvemos los datos juntos.
    return { deuda: deuda, impagas: impagas, proximaFecha: proximaFecha };
}

// Calcula el estado de una deuda de Deudores: cuánto falta cobrar y qué tipo tiene.
function calcularDeudor(deudor) {
    // Sumamos todo lo cobrado.
    const cobrado = datos.cobrosDeudores
        .filter((cobro) => cobro.deudorId === deudor.id)
        .reduce((suma, cobro) => suma + cobro.monto, 0);
    // Lo que falta cobrar. Nunca baja de 0.
    const saldo = Math.max(0, redondear(deudor.monto - cobrado));
    // Elegimos el tipo: cobrada, incobrable, morosa o al día.
    let tipo = 'on-time';
    if (saldo === 0) tipo = 'collected';
    else if (deudor.baja) tipo = 'uncollectible';
    else if (deudor.fechaLimite < fechaDeHoy()) tipo = 'delinquent';
    // Devolvemos el saldo y el tipo.
    return { saldo: saldo, tipo: tipo };
}

// Calcula la escala del gráfico: un número redondo igual o mayor que el valor más alto.
function calcularEscala(maximo) {
    // Si no hay datos, usamos una escala cualquiera.
    if (maximo <= 0) return 1000;
    // Potencia de 10 más cercana por debajo: para 1840000 es 1000000.
    const potencia = Math.pow(10, Math.floor(Math.log10(maximo)));
    // Probamos números redondos de menor a mayor. El primero que alcanza es la escala.
    for (const factor of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
        if (factor * potencia >= maximo) return factor * potencia;
    }
    // Si nada alcanzó (no debería pasar), usamos la siguiente potencia.
    return potencia * 10;
}

// ---------- 6. DIBUJAR LA PANTALLA ----------

// Dibuja la cabecera: el nombre del mes y las flechas.
function dibujarCabecera() {
    // Año del mes elegido.
    const anio = mesElegido.slice(0, 4);
    // Texto del mes: "October 2026".
    const textoMes = nombreDeMes(mesElegido, false) + ' ' + anio;
    etiquetaMes.textContent = textoMes;
    subtitulo.textContent = 'This is your business in ' + textoMes;
    // La flecha izquierda se apaga en el primer mes. La derecha, en el mes actual.
    botonAnterior.disabled = mesElegido <= mesMinimo;
    botonSiguiente.disabled = mesElegido >= claveDeMes(fechaDeHoy());
}

// Dibuja las tarjetas de resumen.
function dibujarTarjetas() {
    // Totales del mes elegido y del mes anterior.
    const actual = totalesDelMes(mesElegido);
    const mesPrevio = sumarMeses(mesElegido, -1);
    const anterior = totalesDelMes(mesPrevio);
    // Balances de los dos meses.
    const balance = redondear(actual.ingresos - actual.egresos);
    const balanceAnterior = redondear(anterior.ingresos - anterior.egresos);
    // Escribimos los montos.
    montoIngresos.textContent = formatearDinero(actual.ingresos);
    montoEgresos.textContent = formatearDinero(actual.egresos);
    // Un balance negativo lleva "-" y se pinta de rojo.
    montoBalance.textContent = balance < 0 ? '- ' + formatearDinero(Math.abs(balance)) : formatearDinero(balance);
    montoBalance.classList.toggle('home-negative', balance < 0);
    // Escribimos los porcentajes de cambio.
    cambioIngresos.textContent = formatearVariacion(actual.ingresos, anterior.ingresos);
    cambioEgresos.textContent = formatearVariacion(actual.egresos, anterior.egresos);
    cambioBalance.textContent = formatearVariacion(balance, balanceAnterior);
    // Escribimos "vs. September" en las tres tarjetas.
    const textoPrevio = 'vs. ' + nombreDeMes(mesPrevio, false);
    mesIngresos.textContent = textoPrevio;
    mesEgresos.textContent = textoPrevio;
    mesBalance.textContent = textoPrevio;
    // Tarjeta "Pending": siempre muestra la situación de hoy.
    // Por pagar: la deuda de todos los proveedores y acreedores.
    const porPagar = datos.proveedores.reduce((suma, proveedor) => suma + calcularDeudaProveedor(proveedor.id).deuda, 0);
    // Por cobrar: el saldo de las deudas que todavía se pueden cobrar (sin las incobrables).
    const porCobrar = datos.deudores.reduce((suma, deudor) => {
        const info = calcularDeudor(deudor);
        return info.tipo === 'collected' || info.tipo === 'uncollectible' ? suma : suma + info.saldo;
    }, 0);
    montoPorCobrar.textContent = formatearDinero(redondear(porCobrar));
    montoPorPagar.textContent = formatearDinero(redondear(porPagar));
}

// Dibuja el gráfico de barras de los últimos 6 meses.
function dibujarGrafico() {
    // Lista de los 6 meses, del más viejo al elegido.
    const meses = [];
    for (let i = MESES_DEL_GRAFICO - 1; i >= 0; i--) meses.push(sumarMeses(mesElegido, -i));
    // Totales de cada mes.
    const totales = meses.map(totalesDelMes);
    // El valor más alto entre todas las barras.
    const maximo = Math.max(0, ...totales.map((t) => Math.max(t.ingresos, t.egresos)));
    // La escala del gráfico: un número redondo.
    const escala = calcularEscala(maximo);
    // Eje vertical: 5 números, del más alto al cero.
    ejeY.innerHTML = [4, 3, 2, 1, 0].map((i) => '<span>' + formatearCompacto((escala * i) / 4, true) + '</span>').join('');
    // Un grupo por mes.
    gruposDelGrafico.innerHTML = meses.map((clave, indice) => {
        // El último mes es el elegido. Lleva fondo azul y números sobre las barras.
        const activo = indice === meses.length - 1;
        // Altura de cada barra, en porcentaje de la escala.
        const alturaIngresos = Math.round((totales[indice].ingresos / escala) * 1000) / 10;
        const alturaEgresos = Math.round((totales[indice].egresos / escala) * 1000) / 10;
        // Número flotante encima de cada barra. Solo en el mes elegido.
        const valorIngresos = activo ? '<span class="chart-bar__value chart-bar__value--income">' + formatearCompacto(totales[indice].ingresos, false) + '</span>' : '';
        const valorEgresos = activo ? '<span class="chart-bar__value chart-bar__value--expense">' + formatearCompacto(totales[indice].egresos, false) + '</span>' : '';
        // Armamos el grupo.
        return `
            <div class="chart-group${activo ? ' chart-group--active' : ''}">
                <div class="chart-bars">
                    <div class="chart-bar chart-bar--income" style="height: ${alturaIngresos}%">${valorIngresos}</div>
                    <div class="chart-bar chart-bar--expense" style="height: ${alturaEgresos}%">${valorEgresos}</div>
                </div>
                <span class="chart-group__label">${nombreDeMes(clave, true)}</span>
            </div>`;
    }).join('');
}

// Dibuja la dona de egresos por categoría.
function dibujarDona() {
    // Egresos del mes elegido.
    const egresos = datos.movimientos.filter((m) => m.tipo === 'expense' && claveDeMes(m.fecha) === mesElegido);
    // Total de egresos.
    const total = redondear(egresos.reduce((suma, m) => suma + m.monto, 0));
    // Escribimos el mes y el total en el centro.
    textoMesDona.textContent = nombreDeMes(mesElegido, false);
    totalDona.textContent = formatearCompacto(total, true);
    // Si no hay egresos, la dona queda gris y la leyenda muestra un mensaje.
    dona.classList.toggle('donut--empty', total === 0);
    if (total === 0) {
        leyendaDona.innerHTML = '<li class="legend__empty">No expenses this month</li>';
        return;
    }
    // Sumamos los egresos por categoría. Una categoría borrada o vacía cuenta como "No category".
    const sumas = {};
    egresos.forEach((movimiento) => {
        // Buscamos la categoría del movimiento.
        const categoria = datos.categoriasMovimientos.find((c) => c.id === movimiento.categoriaId);
        const nombre = categoria ? categoria.nombre : 'No category';
        // Sumamos el monto a esa categoría.
        sumas[nombre] = (sumas[nombre] || 0) + movimiento.monto;
    });
    // Convertimos las sumas en una lista y la ordenamos: la categoría más grande primero.
    let lista = Object.keys(sumas).map((nombre) => ({ nombre: nombre, monto: sumas[nombre] }))
        .sort((a, b) => b.monto - a.monto);
    // Si hay más de 5, dejamos las 4 más grandes y juntamos el resto en "Others".
    if (lista.length > CATEGORIAS_DE_LA_DONA) {
        const otros = lista.slice(CATEGORIAS_DE_LA_DONA - 1).reduce((suma, item) => suma + item.monto, 0);
        lista = lista.slice(0, CATEGORIAS_DE_LA_DONA - 1).concat([{ nombre: 'Others', monto: otros }]);
    }
    // Calculamos dónde termina cada color de la dona. Los colores que sobran terminan en 100 %.
    let acumulado = 0;
    for (let i = 0; i < CATEGORIAS_DE_LA_DONA - 1; i++) {
        // Sumamos el monto de esta categoría, si existe.
        if (i < lista.length) acumulado += lista[i].monto;
        // El final de este color, en porcentaje. Si ya no quedan categorías, vale 100.
        const final = i < lista.length - 1 ? (acumulado / total) * 100 : 100;
        dona.style.setProperty('--stop-' + (i + 1), final + '%');
    }
    // Dibujamos la leyenda: nombre y porcentaje de cada categoría.
    leyendaDona.innerHTML = lista.map((item) => `
        <li class="legend__item">
            <span class="legend__dot"></span>
            <span class="legend__name">${escaparHtml(item.nombre)}</span>
            <span class="legend__percent">${Math.round((item.monto / total) * 100)}%</span>
        </li>`).join('');
}

// Dibuja la tabla con los últimos movimientos del mes elegido.
function dibujarMovimientos() {
    // Movimientos del mes elegido, del más nuevo al más viejo.
    const lista = datos.movimientos
        .filter((movimiento) => claveDeMes(movimiento.fecha) === mesElegido)
        .sort((a, b) => {
            // Primero decide la fecha. Con la misma fecha, decide el id.
            if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
            return b.id - a.id;
        })
        .slice(0, CANTIDAD_MOVIMIENTOS);
    // Si no hay movimientos, mostramos un mensaje.
    if (lista.length === 0) {
        cuerpoMovimientos.innerHTML = '<tr><td colspan="4" class="home-empty">No movements this month yet</td></tr>';
        return;
    }
    // Una fila por movimiento.
    cuerpoMovimientos.innerHTML = lista.map((movimiento) => {
        // Datos que cambian según el tipo.
        const esIngreso = movimiento.tipo === 'income';
        const icono = esIngreso ? 'south_west' : 'north_east';
        // El ingreso lleva "+" y el egreso lleva una raya larga.
        const monto = (esIngreso ? '+ ' : '– ') + formatearDinero(movimiento.monto);
        // Buscamos la categoría. Sin categoría, usamos un gris.
        const categoria = datos.categoriasMovimientos.find((c) => c.id === movimiento.categoriaId);
        const color = categoria ? 'var(' + categoria.color + ')' : 'var(--color-text-muted)';
        const nombreCategoria = categoria ? escaparHtml(categoria.nombre) : 'No category';
        // Armamos la fila.
        return `
            <tr class="movement-row movement-row--${esIngreso ? 'income' : 'expense'}" data-id="${movimiento.id}" data-type="${movimiento.tipo}">
                <td class="movement-row__date">${formatearDiaMes(movimiento.fecha)}</td>
                <td>
                    <div class="movement-row__description">
                        <span class="movement-row__icon"><span class="material-symbols-outlined">${icono}</span></span>
                        <span class="movement-row__name">${escaparHtml(movimiento.descripcion)}</span>
                    </div>
                </td>
                <td>
                    <span class="category-chip">
                        <span class="category-chip__dot" style="--dot-color: ${color}"></span>
                        <span class="category-chip__name">${nombreCategoria}</span>
                    </span>
                </td>
                <td class="movement-row__amount">${monto}</td>
            </tr>`;
    }).join('');
}

// Crea el HTML de un aviso de la lista "Needs attention".
function crearAviso(clase, tipo, icono, titulo, subtitulo, accion, textoBoton) {
    return `
        <li class="attention-item attention-item--${clase}" data-type="${tipo}">
            <span class="attention-item__icon"><span class="material-symbols-outlined">${icono}</span></span>
            <div class="attention-item__text">
                <p class="attention-item__title">${escaparHtml(titulo)}</p>
                <p class="attention-item__subtitle">${escaparHtml(subtitulo)}</p>
            </div>
            <button type="button" class="attention-item__action" data-action="${accion}">${textoBoton}</button>
        </li>`;
}

// Dibuja la lista "Needs attention". Muestra solo los avisos que corresponden a hoy.
function dibujarAtencion() {
    // Fecha de hoy y lista de avisos.
    const hoy = fechaDeHoy();
    const avisos = [];
    // 1. Productos con stock bajo o sin stock.
    const bajos = datos.productos
        .filter((producto) => producto.stock === 0 || producto.stock < producto.minimo)
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
    if (bajos.length > 0) {
        avisos.push(crearAviso('warning', 'low-stock', 'warning',
            bajos.length + (bajos.length === 1 ? ' product' : ' products') + ' with low stock',
            formatearLista(bajos.map((p) => p.nombre)), 'go-inventory', 'View'));
    }
    // 2. Cobros vencidos: deudas morosas.
    const morosas = datos.deudores.map(calcularDeudor).filter((info) => info.tipo === 'delinquent');
    if (morosas.length > 0) {
        const totalMoroso = redondear(morosas.reduce((suma, info) => suma + info.saldo, 0));
        avisos.push(crearAviso('danger', 'overdue-debts', 'group',
            morosas.length + (morosas.length === 1 ? ' overdue collection' : ' overdue collections'),
            formatearDinero(totalMoroso) + ' to collect', 'go-debtors', 'View'));
    }
    // Calculamos la deuda de cada proveedor, una sola vez, para los dos avisos siguientes.
    const deudas = datos.proveedores
        .map((proveedor) => ({ proveedor: proveedor, info: calcularDeudaProveedor(proveedor.id) }))
        .filter((item) => item.info.deuda > 0);
    // 3. Pagos vencidos a proveedores.
    const vencidos = deudas.filter((item) => item.info.impagas.some((impaga) => impaga.fechaLimite < hoy));
    if (vencidos.length > 0) {
        // Suma de lo impago con fecha límite vencida.
        const totalVencido = redondear(vencidos.reduce((suma, item) =>
            suma + item.info.impagas.filter((impaga) => impaga.fechaLimite < hoy).reduce((s, impaga) => s + impaga.pendiente, 0), 0));
        avisos.push(crearAviso('danger', 'overdue-supplier-payments', 'local_shipping',
            vencidos.length + (vencidos.length === 1 ? ' overdue payment' : ' overdue payments') + ' to suppliers',
            formatearDinero(totalVencido) + ' to pay', 'go-suppliers', 'View'));
    }
    // 4. Próximo pago a un proveedor: el que vence antes, dentro de los próximos 7 días.
    const proximos = deudas
        .map((item) => ({ item: item, dias: diasEntre(hoy, item.info.proximaFecha) }))
        .filter((dato) => dato.dias >= 0 && dato.dias <= DIAS_PRONTO)
        .sort((a, b) => (a.dias - b.dias) || (b.item.info.deuda - a.item.info.deuda));
    if (proximos.length > 0) {
        const siguiente = proximos[0];
        avisos.push(crearAviso('info', 'supplier-payment', 'schedule',
            'Payment to supplier ' + (siguiente.dias === 0 ? 'today' : 'in ' + textoDias(siguiente.dias)),
            siguiente.item.proveedor.nombre + ' · ' + formatearDinero(siguiente.item.info.deuda), 'go-suppliers', 'View'));
    }
    // 5. Ventas de hoy: aparece si no hay ningún ingreso con fecha de hoy.
    if (!datos.movimientos.some((m) => m.tipo === 'income' && m.fecha === hoy)) {
        avisos.push(crearAviso('success', 'missing-sales', 'edit',
            "You haven't registered today's sales", 'It takes less than a minute', 'load-sales', 'Load'));
    }
    // Escribimos la cantidad de avisos.
    contadorAtencion.textContent = avisos.length;
    // Si no hay avisos, mostramos un mensaje. Si hay, los dibujamos.
    listaAtencion.innerHTML = avisos.length === 0 ? '<li class="attention-empty">Everything is up to date</li>' : avisos.join('');
}

// Dibuja todo de una vez.
function dibujarTodo() {
    dibujarCabecera();
    dibujarTarjetas();
    dibujarGrafico();
    dibujarDona();
    dibujarMovimientos();
    dibujarAtencion();
}

// ---------- 7. BOTONES ----------

// Flecha izquierda: va al mes anterior, si hay datos.
botonAnterior.addEventListener('click', () => {
    // Si ya estamos en el primer mes, no hacemos nada.
    if (mesElegido <= mesMinimo) return;
    mesElegido = sumarMeses(mesElegido, -1);
    dibujarTodo();
});

// Flecha derecha: va al mes siguiente, hasta el mes actual.
botonSiguiente.addEventListener('click', () => {
    // Si ya estamos en el mes actual, no hacemos nada.
    if (mesElegido >= claveDeMes(fechaDeHoy())) return;
    mesElegido = sumarMeses(mesElegido, 1);
    dibujarTodo();
});

// "New movement" y "See all" llevan a la página Movements.
botonMovimientoNuevo.addEventListener('click', () => irA(RUTAS['new-movement']));
botonVerTodos.addEventListener('click', () => irA(RUTAS['go-movements']));

// Botones de la lista "Needs attention". Escuchamos los clics en toda la lista.
listaAtencion.addEventListener('click', (evento) => {
    // Buscamos si el clic fue sobre un botón de aviso.
    const boton = evento.target.closest('button[data-action]');
    // Si fue sobre un botón, vamos a la página que le corresponde.
    if (boton && RUTAS[boton.dataset.action]) irA(RUTAS[boton.dataset.action]);
});

// ---------- 8. INICIO ----------

// Esta función se ejecuta cuando la página termina de cargar.
async function iniciar() {
    // Si falta el puente de main.js, avisamos en la lista.
    if (!window.veyro) {
        listaAtencion.innerHTML = '<li class="attention-empty">Could not connect to the data file.</li>';
        return;
    }
    // Leemos los datos guardados.
    await cargarDatos();
    // Si es la primera vez, guardamos la fecha de primer uso. Marca el primer mes que se puede ver.
    if (!datos.ajustes.fechaInicio) {
        datos.ajustes.fechaInicio = fechaDeHoy();
        await guardar();
    }
    // El primer mes que se puede ver es el más viejo entre la fecha de primer uso y el primer movimiento.
    mesMinimo = claveDeMes(datos.ajustes.fechaInicio);
    datos.movimientos.forEach((movimiento) => {
        if (claveDeMes(movimiento.fecha) < mesMinimo) mesMinimo = claveDeMes(movimiento.fecha);
    });
    // Empezamos viendo el mes actual.
    mesElegido = claveDeMes(fechaDeHoy());
    // Dibujamos la pantalla.
    dibujarTodo();
}

// Ejecutamos la función de inicio.
iniciar();
