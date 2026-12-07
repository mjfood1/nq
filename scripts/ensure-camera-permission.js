#!/usr/bin/env node
/**
 * Asegura que la app Android tenga permiso de camara para el escaner QR.
 * Es idempotente: si el permiso ya esta, no modifica nada.
 */
const fs = require('fs');
const path = require('path');

const manifestPath = path.join(
    __dirname,
    '..',
    'android',
    'app',
    'src',
    'main',
    'AndroidManifest.xml'
);

if (!fs.existsSync(manifestPath)) {
    console.log('[camera] No existe android/; se omite el permiso de camara.');
    process.exit(0);
}

let xml = fs.readFileSync(manifestPath, 'utf8');
let changed = false;

if (!xml.includes('android.permission.CAMERA')) {
    xml = xml.replace(
        /<\/manifest>\s*$/,
        '    <uses-permission android:name="android.permission.CAMERA" />\n</manifest>\n'
    );
    changed = true;
}

if (!xml.includes('android.hardware.camera"')) {
    xml = xml.replace(
        /<\/manifest>\s*$/,
        '    <uses-feature android:name="android.hardware.camera" android:required="false" />\n' +
        '    <uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />\n' +
        '</manifest>\n'
    );
    changed = true;
}

if (changed) {
    fs.writeFileSync(manifestPath, xml);
    console.log('[camera] Permiso de camara agregado al AndroidManifest.');
} else {
    console.log('[camera] Permiso de camara ya presente.');
}
