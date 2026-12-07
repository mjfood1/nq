/**
 * Compila las vistas EJS del frontend a HTML estatico dentro de frontend/www.
 * Este HTML es el que empaqueta Capacitor en la APK.
 *
 * Uso: npm run build:frontend
 */
const fs = require('fs');
const path = require('path');
const ejs = require('ejs');
const config = require('../config');

const ROOT = path.resolve(__dirname, '..');
const VIEWS = path.join(ROOT, 'frontend', 'views');
const PUBLIC = path.join(ROOT, 'frontend', 'public');
const OUT = path.join(ROOT, 'frontend', 'www');

const fechaDemo = {
    dia: '1',
    mes: 'enero',
    año: '2026',
    horas: '12',
    minutos: '00',
    ampm: 'a. m.'
};

const usuarioDemo = {
    nombre: 'Usuario',
    segundoNombre: '',
    apellido: '',
    segundoApellido: '',
    telefono: '3000000000',
    saldo: 0,
    role: 'usuario'
};

const transferenciaDemo = {
    tipo: 'Envío realizado',
    de: 'Para',
    nombre: 'Destinatario',
    receptorNombre: 'Destinatario',
    receptorTelefono: '3000000000',
    emisorTelefono: '3000000000',
    emisorNombre: 'Usuario',
    emisor: '3000000000',
    telefono: '3000000000',
    monto: 0,
    fecha: fechaDemo,
    referencia: '0000000000',
    mensaje: ''
};

const qrDemo = {
    tipo: 'wallet',
    nombre: 'Comercio',
    monto: 0,
    telefono: '3000000000',
    emisor: '3000000000',
    fecha: fechaDemo,
    referencia: '0000000000',
    llave: '',
    bancoDestino: '',
    mensaje: ''
};

const baseData = {
    config,
    usuario: usuarioDemo,
    movimientos: [],
    error: undefined,
    success: undefined
};

const pages = [
    { view: 'login.ejs', out: 'index.html', data: {} },
    { view: 'dashboard.ejs', out: 'dashboard.html', data: {} },
    { view: 'movimientos.ejs', out: 'movimientos.html', data: {} },
    {
        view: 'comprobante.ejs',
        out: 'comprobante.html',
        data: {
            comprobante: transferenciaDemo,
            esEnvio: true,
            origen: 'movimientos'
        }
    },
    {
        view: 'comprobante-qr.ejs',
        out: 'comprobante-qr.html',
        data: {
            comprobante: qrDemo,
            origen: 'movimientos'
        }
    },
    { view: 'registro-usuario.ejs', out: 'registro-usuario.html', data: {} },
    { view: 'offline.ejs', out: 'offline.html', data: {} },
    { view: 'error.ejs', out: 'error.html', data: {} }
];

function copyDir(src, dest) {
    fs.mkdirSync(dest, { recursive: true });

    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);

        if (entry.isDirectory()) {
            copyDir(srcPath, destPath);
        } else if (entry.isFile()) {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

function rewriteLinks(html) {
    return html
        .replace(/href="\/dashboard"/g, 'href="/dashboard.html"')
        .replace(/href="\/movimientos"/g, 'href="/movimientos.html"')
        .replace(/href="\/login"/g, 'href="/index.html"')
        .replace(/href="\/admin\/registro"/g, 'href="/registro-usuario.html"')
        .replace(/href="\/logout"/g, 'href="#" data-action="logout"')
        .replace(/href="\/"/g, 'href="/index.html"')
        .replace(/window\.location\.href='\/movimientos'/g, "window.location.href='/movimientos.html'")
        .replace(/window\.location\.href='\/dashboard'/g, "window.location.href='/dashboard.html'")
        .replace(/window\.location\.href='\/'/g, "window.location.href='/index.html'")
        .replace(/window\.location\.href="\/movimientos"/g, 'window.location.href="/movimientos.html"')
        .replace(/window\.location\.href="\/dashboard"/g, 'window.location.href="/dashboard.html"');
}

function renderPage(page) {
    const file = path.join(VIEWS, page.view);
    const template = fs.readFileSync(file, 'utf8');
    const data = Object.assign({}, baseData, page.data);

    const html = ejs.render(template, data, {
        filename: file,
        rmWhitespace: false
    });

    const finalHtml = rewriteLinks(html);
    fs.writeFileSync(path.join(OUT, page.out), finalHtml, 'utf8');
    return page.out;
}

function main() {
    console.log('Limpiando', OUT);
    fs.rmSync(OUT, { recursive: true, force: true });
    fs.mkdirSync(OUT, { recursive: true });

    console.log('Copiando assets estaticos...');
    copyDir(PUBLIC, OUT);

    console.log('Compilando vistas EJS...');
    for (const page of pages) {
        const out = renderPage(page);
        console.log('  ✓', page.view, '->', out);
    }

    console.log('Frontend estatico listo en frontend/www');
}

main();
