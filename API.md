# Demo Wallet API v1

API JSON pura (sin HTML) con autenticación JWT. El frontend EJS original quedó movido a `frontend/` sin modificaciones y ya no es servido por el backend.

Base URL: `/api/v1`

## Autenticación

Se usa **JWT con Bearer tokens**:

- **Access token**: se envía en cada petición protegida como `Authorization: Bearer <accessToken>`.
- **Refresh token**: se usa solo en `POST /auth/refresh` para renovar tokens (rotación de un solo uso).

### Tiempos de sesión

| Token | TTL por defecto | Variable de entorno |
|-------|-----------------|---------------------|
| Access token | 4 minutos | `JWT_ACCESS_TTL` |
| Refresh token | 5 minutos | `JWT_REFRESH_TTL` |
| Sesión absoluta máxima | 10 minutos (600 s) | `JWT_MAX_SESSION_SECONDS` |

Reglas:

- La sesión se renueva mientras haya actividad dentro de la ventana del refresh token (inactividad máxima ≈ 5 min).
- Pasados **10 minutos** desde el login (`auth_time`), ningún refresh es válido: hay que volver a iniciar sesión.
- Cada refresh revoca el token anterior y emite uno nuevo (rotación atómica).

### Formato de respuestas

Éxito:

```json
{ "success": true, "...": "..." }
```

Error:

```json
{ "success": false, "error": "Descripción" }
```

### Códigos de estado

- `400` petición inválida
- `401` no autenticado / token inválido o expirado
- `403` sin permisos
- `404` recurso no encontrado
- `409` conflicto (duplicado)
- `413` cuerpo demasiado grande
- `500` error interno

---

## Endpoints públicos

### `GET /`
Información básica de la API.

### `GET /ping`
Health check. Responde texto `Pong`.

### `GET /api/v1/config`
Configuración visual de la app.

```json
{ "success": true, "config": { "appName": "Demo Wallet", "colors": { ... }, "apiVersion": "v1" } }
```

### `POST /api/v1/auth/check-phone`
Verifica si un teléfono existe.

Body: `{ "telefono": "3001234567" }`
Respuesta: `{ "success": true, "exists": true }`

### `POST /api/v1/auth/login`
Inicia sesión y devuelve tokens.

Body: `{ "telefono": "3001234567", "pin": "1234" }`

Respuesta:

```json
{
  "success": true,
  "accessToken": "...",
  "refreshToken": "...",
  "accessTokenExpiresAt": "2026-12-05T20:00:00.000Z",
  "refreshTokenExpiresAt": "2026-12-05T20:01:00.000Z",
  "sessionExpiresAt": "2026-12-05T20:06:00.000Z",
  "user": { "id": "...", "nombre": "...", "telefono": "...", "saldo": 0, "role": "usuario" }
}
```

### `POST /api/v1/auth/refresh`
Renueva los tokens.

Body: `{ "refreshToken": "..." }`
Respuesta: igual que login (nuevos `accessToken` y `refreshToken`).

### `POST /api/v1/auth/logout`
Revoca el refresh token.

Body: `{ "refreshToken": "..." }`
Respuesta: `{ "success": true, "message": "Sesión cerrada" }`

---

## Endpoints protegidos

Todos requieren `Authorization: Bearer <accessToken>`.

### `GET /api/v1/auth/me`
Devuelve el usuario actual.

### `GET /api/v1/dashboard`
Saldo y últimos 5 movimientos.

```json
{ "success": true, "user": { ... }, "movements": [ ... ] }
```

### `GET /api/v1/movements`
Lista paginada de movimientos.

Query params:

- `page` (default `1`)
- `limit` (default `7`, máx `50`)
- `filter` / `filtro`: `today` (default) o `all`
- `search`: filtra por nombre o referencia

Respuesta:

```json
{
  "success": true,
  "movements": [ ... ],
  "page": 1,
  "limit": 7,
  "total": 12,
  "hasMore": true
}
```

### `POST /api/v1/users/search`
Busca un usuario por teléfono (excluyendo al propio usuario).

Body: `{ "telefono": "3001234567" }`

### `POST /api/v1/users/transfer-recipient`
Crea un destinatario nuevo (PIN por defecto `6951`).

Body:

```json
{
  "telefono": "3001234567",
  "nombre": "Juan",
  "segundoNombre": "",
  "apellido": "Pérez",
  "segundoApellido": ""
}
```

### `POST /api/v1/transfers`
Transferencia entre billeteras.

Body: `{ "telefonoDestino": "3001234567", "monto": 1000, "mensaje": "opcional" }`

Respuesta:

```json
{
  "success": true,
  "balance": 9000,
  "transfer": { "referencia": "...", "monto": 1000, "fecha": "..." },
  "receipt": { ... }
}
```

### `POST /api/v1/transfers/qr`
Pago con QR guardado.

Body:

```json
{
  "tipo": "wallet",
  "monto": 1000,
  "mensaje": "opcional",
  "qrId": "ObjectId",
  "telefono": "3001234567"
}
```

Para `tipo: "breb"` enviar `llave` y `bancoDestino` en lugar de `telefono`.

### `POST /api/v1/qr/search`
Busca un QR guardado del usuario.

Body: `{ "qrData": "..." }`
Respuesta: `{ "success": true, "registered": true, "qr": { ... } }`

### `POST /api/v1/qr`
Registra un QR para el usuario.

Body:

```json
{
  "tipo": "wallet",
  "qrData": "...",
  "nombre": "Comercio",
  "llave": "",
  "bancoDestino": "",
  "numeroEmisor": ""
}
```

### `GET /api/v1/receipts/:referencia`
Comprobante de transferencia (envío o recepción).

### `GET /api/v1/receipts/qr/:referencia`
Comprobante de pago QR.

### `POST /api/v1/admin/users`
**(Solo admin)** Crea un usuario.

Body:

```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "telefono": "3001234567",
  "pin": "1234",
  "saldoInicial": 0
}
```

---

## Frontend estático y APK (Capacitor)

El backend ya no renderiza HTML. El frontend vive en:

- `frontend/views/`: plantillas EJS originales (solo se usan en el build).
- `frontend/public/`: CSS, JS, imágenes, fuentes y manifest.
- `frontend/www/`: salida estática generada (HTML + assets). **No se edita a mano.**

### 1. Configurar la URL de la API

Edita `frontend/public/js/config.js`:

```js
const DEFAULT_API = 'https://tu-backend.com/api/v1';
```

También se puede sobrescribir sin recompilar, por ejemplo desde la consola del navegador:

```js
localStorage.setItem('nq_api_base', 'https://tu-backend.com/api/v1');
```

> La URL debe ser **absoluta** e incluir `/api/v1`, porque en la APK el frontend se sirve desde `https://localhost`, no desde el dominio del backend.

### 2. Generar el frontend estático

```bash
npm run build:frontend
```

Esto compila las vistas a `frontend/www/index.html`, `dashboard.html`, `movimientos.html`, etc., y copia `frontend/public/`.

Para probarlo en local:

```bash
npx serve frontend/www
# o
python -m http.server 8080 --directory frontend/www
```

### 3. Sincronizar con Capacitor

```bash
npm run cap:sync
```

### 4. Compilar la APK

La APK **no se puede compilar en Termux** (falta Java, Android SDK y Gradle). Hazlo en un PC con Android Studio o en CI:

```bash
# Requisitos: JDK 21+ y Android SDK (compileSdk 37)
npm install
npm run build:frontend
npx cap sync android
npx cap open android      # abre Android Studio y compila
```

O por línea de comandos:

```bash
npm run cap:build:android # genera app-debug.apk
```

La APK queda en `android/app/build/outputs/apk/debug/app-debug.apk`.

### Notas

- El frontend usa CDNs (Tailwind, Lucide, html2canvas, jsQR y `api.qrserver.com`), así que requiere internet.
- Usa siempre HTTPS en el backend: Android bloquea tráfico HTTP en producción (`allowMixedContent: false`).
- Para actualizar la APK tras cambiar vistas o JS: `npm run cap:sync` y recompilar.

---

## CORS y APK (Capacitor)

Orígenes permitidos por defecto:

- `https://localhost` (Capacitor Android)
- `capacitor://localhost` (Capacitor iOS)
- `http://localhost` (desarrollo)

Se puede sobreescribir con la variable de entorno `CORS_ORIGINS` (lista separada por comas).

```env
CORS_ORIGINS=https://localhost,capacitor://localhost,http://localhost,https://tudominio.com
```

Las peticiones sin cabecera `Origin` (apps nativas, curl) se permiten.

---

## Variables de entorno relevantes

```env
PORT=3000
MONGODB_URI=mongodb://...
JWT_SECRET=<secreto access>
JWT_REFRESH_SECRET=<secreto refresh>
JWT_ACCESS_TTL=4m
JWT_REFRESH_TTL=5m
JWT_MAX_SESSION_SECONDS=600
CORS_ORIGINS=https://localhost,capacitor://localhost,http://localhost
DOMINIO=https://tu-dominio.com
```

> `DOMINIO` es opcional; si se define, el servidor hace un `ping` cada 14 minutos para mantenerlo despierto.
