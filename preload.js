// Traemos dos herramientas de Electron.
// contextBridge = construye un puente seguro. ipcRenderer = envía mensajes a main.js.
const { contextBridge, ipcRenderer } = require('electron');

// Creamos un objeto llamado "veyro". Las páginas lo usan con: window.veyro
contextBridge.exposeInMainWorld('veyro', {
    // leerDatos() le pide a main.js los datos guardados.
    leerDatos: () => ipcRenderer.invoke('datos:leer'),
    // guardarDatos(datos) le envía a main.js los datos para que los guarde.
    guardarDatos: (datos) => ipcRenderer.invoke('datos:guardar', datos),
    // exportarArchivo(nombre, contenido, opciones) le pide a main.js que guarde un archivo donde elija el usuario.
    exportarArchivo: (nombre, contenido, opciones) => ipcRenderer.invoke('archivo:exportar', nombre, contenido, opciones),
    // abrirArchivo(opciones) le pide a main.js que deje elegir un archivo y devuelva su contenido.
    abrirArchivo: (opciones) => ipcRenderer.invoke('archivo:abrir', opciones),
    // borrarTodo() le pide a main.js que borre todos los datos (menos el nombre y la imagen del negocio).
    borrarTodo: () => ipcRenderer.invoke('datos:borrar-todo')
});
