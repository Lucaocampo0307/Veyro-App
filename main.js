// Traemos las herramientas de Electron que vamos a usar.
// app = la aplicación. BrowserWindow = una ventana. ipcMain = recibe mensajes de la pantalla.
// dialog = ventanas del sistema, como "Guardar como". Menu = la barra de menú. screen = datos de la pantalla.
const { app, BrowserWindow, ipcMain, dialog, Menu, screen } = require('electron');
// "path" sirve para armar direcciones de carpetas y archivos.
const path = require('path');
// "fs" (file system) sirve para leer y escribir archivos en la computadora.
const fs = require('fs');

// Aquí guardamos la ventana principal. Sirve para traerla al frente si el usuario abre la app dos veces.
let ventanaPrincipal = null;

// Fija la carpeta de datos en "Veyro". Si la carpeta nueva no tiene datos y la vieja sí, copia el archivo.
function prepararCarpetaDeDatos() {
    // "appData" es la carpeta donde Windows guarda los datos de las aplicaciones (AppData\Roaming).
    const carpetaNueva = path.join(app.getPath('appData'), 'Veyro');
    const carpetaVieja = path.join(app.getPath('appData'), 'veyro-app');
    // Le decimos a Electron que use la carpeta nueva como carpeta de datos.
    app.setPath('userData', carpetaNueva);
    // Direcciones del archivo de datos en las dos carpetas.
    const archivoNuevo = path.join(carpetaNueva, 'veyro-datos.json');
    const archivoViejo = path.join(carpetaVieja, 'veyro-datos.json');
    // Solo copiamos si la carpeta nueva no tiene datos y la vieja sí. La carpeta vieja no se borra.
    if (!fs.existsSync(archivoNuevo) && fs.existsSync(archivoViejo)) {
        // "try" intenta hacer algo. Si falla, salta a "catch".
        try {
            fs.mkdirSync(carpetaNueva, { recursive: true });
            fs.copyFileSync(archivoViejo, archivoNuevo);
        } catch (error) {
            // Si no se puede copiar, la app empieza sin datos. No se pierde nada de la carpeta vieja.
            console.error('No se pudieron copiar los datos anteriores:', error);
        }
    }
}

// Preparamos la carpeta de datos antes de que Electron empiece a usarla.
prepararCarpetaDeDatos();

// Esta es la forma de los datos cuando la app se abre por primera vez.
const DATOS_INICIALES = {
    // Lista de categorías. Empieza vacía. El usuario la llena.
    categorias: [],
    // Lista de productos. Empieza vacía.
    productos: []
};

// Esta función devuelve la dirección del archivo donde se guardan los datos.
function rutaDelArchivo() {
    // "userData" es una carpeta que Electron crea para tu app, dentro de la computadora del usuario.
    // En Windows es: C:\Users\TuUsuario\AppData\Roaming\veyro-app
    return path.join(app.getPath('userData'), 'veyro-datos.json');
}

// Esta función lee los datos guardados y los devuelve.
function leerDatos() {
    // Guardamos la dirección del archivo en una variable.
    const ruta = rutaDelArchivo();
    // Si el archivo no existe, es la primera vez que se abre la app.
    if (!fs.existsSync(ruta)) {
        // Devolvemos una copia nueva de los datos iniciales.
        return structuredClone(DATOS_INICIALES);
    }
    // "try" significa: intenta hacer esto. Si algo falla, salta a "catch".
    try {
        // Leemos el texto que hay dentro del archivo.
        const texto = fs.readFileSync(ruta, 'utf-8');
        // Convertimos ese texto en datos que JavaScript entiende.
        const datos = JSON.parse(texto);
        // Mezclamos los datos iniciales con los guardados, para que nunca falte una lista.
        return { ...structuredClone(DATOS_INICIALES), ...datos };
    } catch (error) {
        // Si llegamos acá, el archivo está dañado y no se puede leer.
        console.error('No se pudo leer el archivo de datos:', error);
        // Lo renombramos para no perderlo. Así nunca se borra por accidente.
        fs.renameSync(ruta, ruta.replace('.json', '.danado-' + Date.now() + '.json'));
        // Devolvemos datos vacíos para que la app siga funcionando.
        return structuredClone(DATOS_INICIALES);
    }
}

// Esta función recibe los datos y los guarda en el archivo.
function guardarDatos(datos) {
    // Si lo recibido no es un objeto, avisamos del error y no guardamos nada.
    if (typeof datos !== 'object' || datos === null) {
        throw new Error('Los datos a guardar no son válidos.');
    }
    // Guardamos la dirección del archivo en una variable.
    const ruta = rutaDelArchivo();
    // Creamos una dirección temporal. Primero escribimos ahí.
    const rutaTemporal = ruta + '.tmp';
    // Nos aseguramos de que la carpeta exista. Si no existe, la creamos.
    fs.mkdirSync(path.dirname(ruta), { recursive: true });
    // Escribimos los datos en el archivo temporal. El "2" deja el texto ordenado y fácil de leer.
    fs.writeFileSync(rutaTemporal, JSON.stringify(datos, null, 2), 'utf-8');
    // Si ya había un archivo guardado, hacemos una copia de seguridad.
    if (fs.existsSync(ruta)) {
        fs.copyFileSync(ruta, ruta.replace('.json', '.copia.json'));
    }
    // Cambiamos el nombre del temporal por el nombre final. Así el archivo nunca queda a medias.
    fs.renameSync(rutaTemporal, ruta);
    // Avisamos que todo salió bien.
    return true;
}

// Esta función guarda un archivo de texto (un CSV o una copia de seguridad) donde elija el usuario.
// "opciones" es opcional: puede traer el título de la ventana, la extensión y el nombre del tipo de archivo.
async function exportarArchivo(evento, nombreSugerido, contenido, opciones) {
    // Revisamos que el nombre y el contenido sean texto. Si no, avisamos del error.
    if (typeof nombreSugerido !== 'string' || typeof contenido !== 'string') {
        throw new Error('Los datos a exportar no son válidos.');
    }
    // Si no hay opciones, se guarda un CSV como antes.
    const config = Object.assign({ titulo: 'Export movements', extension: 'csv', descripcion: 'CSV (Excel)' }, opciones || {});
    // "basename" deja solo el nombre del archivo, sin carpetas. Es más seguro.
    const nombreSeguro = path.basename(nombreSugerido);
    // Buscamos la ventana que hizo el pedido, para abrir "Guardar como" encima de ella.
    const ventana = BrowserWindow.fromWebContents(evento.sender);
    // Mostramos la ventana "Guardar como". Empieza en la carpeta Documentos.
    const resultado = await dialog.showSaveDialog(ventana, {
        title: String(config.titulo),
        defaultPath: path.join(app.getPath('documents'), nombreSeguro),
        filters: [{ name: String(config.descripcion), extensions: [String(config.extension)] }]
    });
    // Si el usuario canceló, no escribimos nada.
    if (resultado.canceled || !resultado.filePath) {
        return { estado: 'cancelado' };
    }
    // Escribimos el contenido en el archivo elegido.
    fs.writeFileSync(resultado.filePath, contenido, 'utf-8');
    // Avisamos que todo salió bien y en qué lugar quedó el archivo.
    return { estado: 'guardado', ruta: resultado.filePath };
}

// Esta función deja elegir un archivo de texto al usuario y devuelve su contenido.
async function abrirArchivo(evento, opciones) {
    // Si no hay opciones, se buscan archivos JSON.
    const config = Object.assign({ titulo: 'Open file', extension: 'json', descripcion: 'JSON' }, opciones || {});
    // Buscamos la ventana que hizo el pedido, para abrir "Abrir" encima de ella.
    const ventana = BrowserWindow.fromWebContents(evento.sender);
    // Mostramos la ventana "Abrir". Empieza en la carpeta Documentos.
    const resultado = await dialog.showOpenDialog(ventana, {
        title: String(config.titulo),
        defaultPath: app.getPath('documents'),
        properties: ['openFile'],
        filters: [{ name: String(config.descripcion), extensions: [String(config.extension)] }]
    });
    // Si el usuario canceló, no leemos nada.
    if (resultado.canceled || resultado.filePaths.length === 0) {
        return { estado: 'cancelado' };
    }
    // Buscamos el archivo elegido y revisamos su tamaño. Más de 50 MB no es una copia de seguridad válida.
    const ruta = resultado.filePaths[0];
    if (fs.statSync(ruta).size > 50 * 1024 * 1024) {
        throw new Error('El archivo es demasiado grande.');
    }
    // Leemos el contenido del archivo y lo devolvemos.
    return { estado: 'leido', nombre: path.basename(ruta), contenido: fs.readFileSync(ruta, 'utf-8') };
}

// Esta función borra todos los datos. Conserva solo el nombre y la imagen del negocio.
function borrarTodo() {
    // Leemos los datos actuales para rescatar el nombre y la imagen del negocio.
    const actuales = leerDatos();
    // Armamos datos nuevos y vacíos.
    const nuevos = structuredClone(DATOS_INICIALES);
    // Si el negocio tenía nombre o imagen, los conservamos.
    if (actuales.ajustes && actuales.ajustes.negocio) {
        nuevos.ajustes = { negocio: actuales.ajustes.negocio };
    }
    // Escribimos el archivo nuevo. Primero en un archivo temporal, para que nunca quede a medias.
    const ruta = rutaDelArchivo();
    const rutaTemporal = ruta + '.tmp';
    fs.mkdirSync(path.dirname(ruta), { recursive: true });
    fs.writeFileSync(rutaTemporal, JSON.stringify(nuevos, null, 2), 'utf-8');
    fs.renameSync(rutaTemporal, ruta);
    // Borramos las copias internas: la copia de seguridad automática y los archivos dañados.
    // Solo borramos archivos de esta carpeta que empiezan con "veyro-datos." y no son el archivo principal.
    const carpeta = path.dirname(ruta);
    fs.readdirSync(carpeta).forEach((nombre) => {
        if (nombre.startsWith('veyro-datos.') && nombre !== path.basename(ruta)) {
            fs.unlinkSync(path.join(carpeta, nombre));
        }
    });
    // Avisamos que todo salió bien.
    return true;
}

// Esta función crea la ventana de la aplicación.
function crearVentana() {
    // Medimos el espacio libre de la pantalla. Así la ventana nunca queda más grande que la pantalla.
    const area = screen.getPrimaryDisplay().workAreaSize;
    // Creamos la ventana con su tamaño y sus opciones.
    ventanaPrincipal = new BrowserWindow({
        // Tamaño de la ventana: 1600 x 900, o menos si la pantalla es más chica.
        width: Math.min(1600, area.width),
        height: Math.min(900, area.height),
        // Tamaño mínimo, para que el diseño no se rompa.
        minWidth: Math.min(1100, area.width),
        minHeight: Math.min(650, area.height),
        // Ícono de la ventana y de la barra de tareas.
        icon: path.join(__dirname, 'build', 'icon.ico'),
        // Opciones de seguridad y conexión.
        webPreferences: {
            // "preload.js" es el puente entre la pantalla y el guardado de datos.
            preload: path.join(__dirname, 'preload.js'),
            // La pantalla no puede usar herramientas peligrosas de Node.js. Es más seguro.
            contextIsolation: true,
            // Las páginas no reciben acceso directo a Node.js. Es más seguro.
            nodeIntegration: false,
            // Las herramientas de desarrollo solo funcionan con "npm start". En la app instalada se apagan.
            devTools: !app.isPackaged
        }
    });
    // Abrimos la página de inicio dentro de la ventana.
    ventanaPrincipal.loadFile('index.html');
}

// Esta función prepara todo cuando Electron está listo.
function iniciarAplicacion() {
    // En la app instalada no mostramos la barra de menú (File, Edit, View).
    if (app.isPackaged) Menu.setApplicationMenu(null);
    // Cuando la pantalla pide "datos:leer", respondemos con los datos guardados.
    ipcMain.handle('datos:leer', () => leerDatos());
    // Cuando la pantalla pide "datos:guardar", guardamos lo que nos envía.
    ipcMain.handle('datos:guardar', (evento, datos) => guardarDatos(datos));
    // Cuando la pantalla pide "archivo:exportar", abrimos "Guardar como" y escribimos el archivo.
    ipcMain.handle('archivo:exportar', (evento, nombreSugerido, contenido, opciones) => exportarArchivo(evento, nombreSugerido, contenido, opciones));
    // Cuando la pantalla pide "archivo:abrir", abrimos "Abrir" y devolvemos el contenido del archivo elegido.
    ipcMain.handle('archivo:abrir', (evento, opciones) => abrirArchivo(evento, opciones));
    // Cuando la pantalla pide "datos:borrar-todo", borramos todos los datos.
    ipcMain.handle('datos:borrar-todo', () => borrarTodo());
    // Creamos la ventana.
    crearVentana();
}

// Pedimos ser la única ventana abierta. Dos ventanas podrían pisarse al guardar los datos.
const esLaUnicaInstancia = app.requestSingleInstanceLock();

if (!esLaUnicaInstancia) {
    // Ya hay otra ventana abierta. Cerramos esta.
    app.quit();
} else {
    // Si el usuario abre la app otra vez, traemos al frente la ventana que ya existe.
    app.on('second-instance', () => {
        if (ventanaPrincipal) {
            if (ventanaPrincipal.isMinimized()) ventanaPrincipal.restore();
            ventanaPrincipal.focus();
        }
    });
    // Esperamos a que Electron esté listo para empezar.
    app.whenReady().then(iniciarAplicacion);
}
