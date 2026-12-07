# Guía de cambios y publicación

Esta guía explica cómo actualizar la app sin depender de otra persona. La APK es estática y el backend está en Render. El archivo `backend.json` de GitHub Pages funciona como “control remoto”: desde ahí puedes cambiar la URL del backend, activar mantenimiento y publicar anuncios sin recompilar la APK.

---

## 1. Arquitectura

```text
APK (Capacitor)
  └─ lee https://mjfood1.github.io/nq-config/backend.json
       └─ usa https://demo-glar.onrender.com/api/v1
            └─ backend Express + MongoDB en Render
```

Archivos importantes:

| Archivo | Para qué sirve |
|---|---|
| `frontend/public/js/config.js` | URL del bootstrap, URL de respaldo y hosts permitidos |
| `frontend/public/js/api.js` | Resuelve el backend, caché, mantenimiento y anuncios |
| `frontend/views/offline.ejs` | Pantalla de sin conexión / mantenimiento |
| `frontend/views/dashboard.ejs` | Contenedor de anuncios en el inicio |
| `frontend/public/js/app.js` | Pinta los anuncios en el dashboard |
| `frontend/public/css/styles.css` | Estilos de los anuncios |
| `scripts/update-icons.sh` | Genera iconos Android y PWA |
| `scripts/build-frontend.js` | Compila EJS a HTML estático en `frontend/www` |
| `backend.json` (repo `nq-config`) | Control remoto de URL, mantenimiento y anuncios |

---

## 2. Qué se puede cambiar sin recompilar la APK

Solo editando `backend.json`:

- URL del backend.
- Activar o desactivar mantenimiento.
- Mensaje de mantenimiento.
- Anuncios/promociones del inicio.

La app consulta ese JSON al abrirse o al volver a primer plano. Si el JSON no responde, usa la URL de respaldo.

> La app guarda una caché corta de 2 minutos. Si acabas de cambiar el JSON y no ves el cambio, cierra la app y vuelve a abrirla.

---

## 3. JSON de control

Repo:

```text
https://github.com/mjfood1/nq-config
```

Archivo:

```text
backend.json
```

URL pública:

```text
https://mjfood1.github.io/nq-config/backend.json
```

Ejemplo completo:

```json
{
  "success": true,
  "url": "https://demo-glar.onrender.com/api/v1",
  "apiVersion": "v1",
  "maintenance": false,
  "message": "",
  "announcements": [
    {
      "id": "promo-diciembre-2026",
      "title": "Promoción de diciembre",
      "message": "Haz una transferencia y participa por un bono de prueba.",
      "image": "https://mjfood1.github.io/nq-config/promo-diciembre.png",
      "buttonText": "Ver más",
      "buttonUrl": "https://mjfood1.github.io/nq-config/promo-diciembre.html",
      "active": true,
      "priority": 10,
      "startAt": "2026-12-01T00:00:00-05:00",
      "endAt": "2026-12-31T23:59:59-05:00"
    }
  ]
}
```

Validar que responda:

```bash
curl -s https://mjfood1.github.io/nq-config/backend.json
```

---

## 4. Cambiar la URL del backend

Edita `backend.json` y cambia `url`:

```json
"url": "https://api.mejv.pro/api/v1"
```

La URL debe:

- Ser HTTPS.
- Incluir `/api/...`, normalmente `/api/v1`.
- Pertenecer a un host permitido.

Hosts permitidos actualmente en la APK:

```text
demo-glar.onrender.com
*.mejv.pro
```

Por eso, si mudas el backend, lo más fácil es usar:

```text
https://api.mejv.pro/api/v1
```

Si usas un dominio nuevo que no sea `mejv.pro`, hay que agregarlo en `frontend/public/js/config.js` y recompilar la APK:

```js
ALLOWED_API_HOSTS: ['demo-glar.onrender.com', 'nuevo-dominio.com'],
ALLOWED_API_DOMAINS: ['mejv.pro'],
```

---

## 5. Activar la pantalla de mantenimiento

En `backend.json`:

```json
{
  "success": true,
  "url": "https://demo-glar.onrender.com/api/v1",
  "apiVersion": "v1",
  "maintenance": true,
  "message": "Estamos actualizando la billetera. Vuelve en unos minutos.",
  "announcements": []
}
```

La app redirige a:

```text
/offline.html?maintenance=1&message=...
```

Esa pantalla usa el mismo diseño de “Sin conexión”, pero cambia el título y el mensaje.

Para desactivar mantenimiento:

```json
"maintenance": false,
"message": ""
```

El cambio se toma al abrir la app o al volver a primer plano. La caché es de 2 minutos.

---

## 6. Publicar anuncios en el inicio

El anuncio aparece **a pantalla completa** al entrar a la app, como en las apps bancarias. Se muestra **cada vez que el usuario entra** mientras siga activo. Si el usuario lo cierra, solo se oculta en esa entrada; al abrir de nuevo la app vuelve a aparecer. Para que deje de mostrarse, pon `active: false` o elimínalo del JSON.

Si hay varios anuncios activos, se pueden deslizar de arriba hacia abajo (uno por pantalla) y aparecen puntos indicadores.

Agrega el arreglo `announcements` al JSON:

```json
"announcements": [
  {
    "id": "aviso-2026-12-07",
    "title": "Nuevo horario de soporte",
    "message": "Atenderemos de 8:00 a.m. a 6:00 p.m.",
    "image": "",
    "buttonText": "",
    "buttonUrl": "",
    "active": true,
    "priority": 5,
    "startAt": "2026-12-07T00:00:00-05:00",
    "endAt": "2026-12-31T23:59:59-05:00"
  }
]
```

Campos:

| Campo | Obligatorio | Descripción |
|---|---|---|
| `id` | Sí | Identificador único del anuncio (para distinguir campañas) |
| `title` | No | Título del anuncio |
| `message` | No | Texto del anuncio |
| `image` | No | URL HTTPS de una imagen |
| `buttonText` | No | Texto del botón |
| `buttonUrl` | No | URL HTTPS del botón |
| `active` | No | `false` lo oculta por completo |
| `priority` | No | Mayor número aparece primero |
| `startAt` | No | Fecha ISO 8601 de inicio |
| `endAt` | No | Fecha ISO 8601 de fin |

Recomendaciones:

- Para retirar un anuncio, pon `active: false` (o bórralo del arreglo). No necesitas cambiar el `id`.
- La imagen debe ser HTTPS. Idealmente **cuadrada de 512×512 px** o más (se muestra a pantalla completa sin recortes).
- **Redirección a un sitio:** usa `buttonUrl` con la URL que quieras abrir y `buttonText` con el texto del botón. Al tocarlo se abre en el navegador del teléfono. Si también pones `image`, tocar la imagen lleva al mismo sitio.
- Ejemplo de redirección:

```json
"buttonText": "Visitar sitio",
"buttonUrl": "https://mi-sitio.com/promocion"
```

- El botón y la imagen deben usar HTTPS.
- Si no quieres anuncios, deja:

```json
"announcements": []
```

> Los anuncios no se pueden cambiar desde el panel de administración. Se cambian editando `backend.json` en GitHub.

---

## 7. Editar el JSON en GitHub Pages

1. Entra a `https://github.com/mjfood1/nq-config`.
2. Abre `backend.json`.
3. Pulsa el lápiz para editar.
4. Cambia el JSON.
5. Pulsa **Commit changes**.
6. Espera unos segundos y valida:

```bash
curl -s https://mjfood1.github.io/nq-config/backend.json
```

GitHub Pages puede tardar hasta 10 minutos en cachear, pero la app agrega un parámetro anti-caché al consultar. Si no ves el cambio, cierra y abre la app.

---

## 8. Recompilar el frontend y la APK

Esto solo es necesario si cambias código, estilos, vistas, iconos o configuración nativa. **No** es necesario para cambios en `backend.json`.

Desde la raíz del proyecto:

```bash
npm run cap:sync
```

Eso compila `frontend/views` a `frontend/www` y copia los archivos a `android/app/src/main/assets/public`.

Luego compila el APK:

```bash
cd android
JAVA_HOME="$PREFIX/lib/jvm/java-21-openjdk" \
ANDROID_HOME="$HOME/android-sdk" \
ANDROID_SDK_ROOT="$HOME/android-sdk" \
./gradlew :app:assembleDebug
```

El APK queda en:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Copiarlo a Descargas:

```bash
cp android/app/build/outputs/apk/debug/app-debug.apk \
   "$HOME/storage/downloads/BilleteraNQ-final.apk"
```

Abrir el instalador:

```bash
termux-open "$HOME/storage/downloads/BilleteraNQ-final.apk"
```

---

## 9. Cambiar el icono

### Opción rápida con el script

Consigue un PNG cuadrado de al menos `1024x1024`. Idealmente con fondo o logo centrado.

```bash
bash scripts/update-icons.sh /ruta/a/tu-icono.png
```

Con un solo argumento, el mismo icono se usa también como icono adaptativo de Android (a sangre completa), que es lo recomendado si el PNG ya trae su propio fondo redondeado, como `frontend/icono.png`.

Si tienes un logo suelto con transparencia y quieres que Android lo centre con margen de seguridad sobre el color de fondo:

```bash
bash scripts/update-icons.sh /ruta/a/tu-icono-fondo.png /ruta/a/tu-logo-transparente.png
```

El script genera:

- `frontend/public/assets/icons/192.png`
- `frontend/public/assets/icons/512.png`
- `android/app/src/main/res/mipmap-*/ic_launcher.png`
- `android/app/src/main/res/mipmap-*/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-*/ic_launcher_foreground.png`

Después:

```bash
npm run cap:sync
cd android
JAVA_HOME="$PREFIX/lib/jvm/java-21-openjdk" \
ANDROID_HOME="$HOME/android-sdk" \
ANDROID_SDK_ROOT="$HOME/android-sdk" \
./gradlew :app:assembleDebug
```

> Si el icono no cambia en el teléfono, desinstala la app y vuelve a instalarla. Algunos lanzadores guardan el icono en caché.

### Cambiar el color de fondo del icono adaptativo

Edita:

```text
android/app/src/main/res/values/ic_launcher_background.xml
```

Ejemplo:

```xml
<color name="ic_launcher_background">#240030</color>
```

### Cambiar el nombre de la app

Actualiza estos archivos:

- `capacitor.config.json` → `appName`
- `android/app/src/main/res/values/strings.xml` → `app_name` y `title_activity_main`
- `frontend/public/manifest.json` → `name` y `short_name`
- `config.js` de la raíz → `appName` (se usa al compilar las vistas)

Después recompila.

### Cambiar el splash

Reemplaza las imágenes en:

```text
android/app/src/main/res/drawable/splash.png
android/app/src/main/res/drawable-port-*/splash.png
android/app/src/main/res/drawable-land-*/splash.png
```

Mantén las mismas dimensiones de cada archivo. Luego recompila.

### Permiso de cámara (escáner QR)

El escáner QR usa la cámara del teléfono. La app debe declarar el permiso en:

```text
android/app/src/main/AndroidManifest.xml
```

Debe contener:

```xml
<uses-permission android:name="android.permission.CAMERA" />
```

Si borras o regeneras la carpeta `android/` con `npx cap add android`, vuelve a agregar esa línea y recompila. La primera vez que abras el escáner, Android pedirá permiso de cámara; acéptalo.

Si antes lo rechazaste, actívalo en:

```text
Ajustes > Apps > Billetera NQ > Permisos > Cámara
```

---

## 10. Subir cambios a GitHub

### Cambios de código

```bash
git status
git add -A
git commit -m "descripcion del cambio"
git push origin production
```

Si Render tiene auto-deploy activado, el backend se actualiza solo. Si no, entra a Render y haz **Manual Deploy**.

### Cambios del JSON

Se hacen directamente en el repo `nq-config`. No requieren push del proyecto principal ni recompilar la APK.

---

## 11. Seguridad

- No subas `.env`.
- No pongas contraseñas, tokens ni la URI de MongoDB en `backend.json`.
- El JSON es público: cualquiera puede leerlo.
- Activa 2FA en GitHub.
- Usa un token de GitHub con permisos mínimos.
- Si compartes la APK, recuerda que es una demo educativa, no un servicio financiero real.

---

## 12. Problemas comunes

### La app se queda en mantenimiento

Revisa `backend.json`:

```json
"maintenance": false
```

Luego cierra y abre la app.

### Un anuncio no aparece

Revisa:

- `active: true` (si está en `false`, no se muestra nunca)
- Fechas `startAt` y `endAt`
- Que `image` y `buttonUrl` sean HTTPS
- Que el JSON esté actualizado en GitHub Pages
- Que la app tenga al menos 2 minutos sin caché: cierra y vuelve a abrir
- Recuerda: si ya lo cerraste, vuelve a aparecer la próxima vez que entres a la app

### La app no conecta con el backend

Prueba:

```bash
curl https://demo-glar.onrender.com/ping
curl https://demo-glar.onrender.com/api/v1/config
```

Si `/ping` responde `Pong` pero la app no carga, revisa los logs de Render y `CORS_ORIGINS`.

### El icono no cambia

Desinstala la app, vuelve a instalar y, si sigue igual, reinicia el lanzador del teléfono.

### El APK no compila

Verifica que existan:

```text
android/local.properties
$HOME/android-sdk
$PREFIX/lib/jvm/java-21-openjdk
```

Y que el archivo `android/local.properties` tenga:

```properties
sdk.dir=/data/data/com.termux/files/home/android-sdk
```
