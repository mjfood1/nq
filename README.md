# Dark Wallet

> **⚠️ AVISO IMPORTANTE:** Esta es una **aplicación web demo** desarrollada exclusivamente con **fines educativos**. No es un servicio financiero real.

## ⚖️ Descargo de Responsabilidad

Este proyecto se proporciona "tal cual", sin garantías de ningún tipo. Los desarrolladores no se hacen responsables del uso indebido de esta aplicación. **No utilice datos reales, contraseñas personales o información financiera sensible en esta demo.** Todo el saldo y las transacciones dentro de la aplicación son ficticias y no tienen valor monetario real.

Una aplicación web de billetera digital robusta que gestiona transferencias, saldos, historial de movimientos y pagos mediante códigos QR, con una interfaz moderna y oscura.

## 🚀 Características Principales

- **Autenticación Segura:** Inicio de sesión mediante número de teléfono y PIN (encriptado con bcrypt).
- **Panel de Control (Dashboard):** Visualización de saldo disponible y accesos directos a las operaciones principales.
- **Transferencias:** Envío de dinero entre usuarios registrados de la plataforma de forma instantánea.
- **Gestión de QR:**
  - Registro y guardado de códigos QR (estándares propios y Bre-B).
  - Transferencias rápidas escaneando o seleccionando QRs guardados.
- **Historial de Movimientos:** Registro detallado de todas las transacciones realizadas con filtros por estado.
- **Comprobantes Digitales:** Generación de recibos visuales profesionales con opción de compartir o descargar como imagen.
- **PWA (Progressive Web App):** Soporte completo para instalación en dispositivos móviles y funcionamiento offline básico.
- **Administración:** Panel dedicado para el registro y gestión de usuarios por parte de un administrador.

## 🛠️ Stack Tecnológico

- **Backend:** Node.js, Express.js (API JSON en `/api/v1`).
- **Base de Datos:** MongoDB con Mongoose.
- **Frontend:** HTML estático generado desde EJS, Tailwind CSS, Vanilla JS.
- **Autenticación:** JWT con access + refresh tokens y rotación.
- **Empaquetado móvil:** Capacitor (Android).
- **Utilidades:** 
  - `Moment-timezone` para manejo preciso de fechas.
  - `Html2canvas` para la generación de comprobantes en imagen.
  - `Lucide Icons` para la iconografía moderna.

## 📁 Estructura del Proyecto

- `app.js`: Punto de entrada de la API y configuración de middleware.
- `models/`: Esquemas de Mongoose (`User`, `Transaction`, `QRTransaction`, `SavedQR`, `RefreshToken`).
- `routes/api/`: Rutas JSON (`auth`, `users`, `dashboard`, `movements`, `transfers`, `qr`, `receipts`, `admin`, `config`).
- `middleware/`: Autenticación JWT, rate limit y manejo de errores.
- `frontend/views/`: Plantillas EJS originales (solo build).
- `frontend/public/`: CSS, JS, imágenes, fuentes y PWA Manifest.
- `frontend/www/`: Frontend estático generado por `npm run build:frontend`.
- `scripts/build-frontend.js`: Compila EJS a HTML y copia los assets.
- `capacitor.config.json`: Configuración de la app Android (`webDir: frontend/www`).
- `android/`: Proyecto nativo generado por Capacitor.

## ⚙️ Configuración y Ejecución

1. **Requisitos:** Node.js y MongoDB.
2. **Variables de Entorno:** Crear un archivo `.env` con:
   ```env
   PORT=3000
   MONGODB_URI=tu_uri_de_mongodb
   JWT_SECRET=una_clave_secreta_para_access
   JWT_REFRESH_SECRET=otra_clave_secreta_para_refresh
   CORS_ORIGINS=https://localhost,capacitor://localhost,http://localhost
   ```
3. **Instalación:**
   ```bash
   npm install
   ```
4. **Ejecución:**
   ```bash
   npm start
   ```
5. **Frontend / APK:** edita `frontend/public/js/config.js` con la URL del backend y ejecuta:
   ```bash
   npm run build:frontend
   npm run cap:sync
   ```
   La APK se compila en un PC con Android Studio (`npm run cap:open:android`).

## 📱 PWA y APK
El frontend estático se puede publicar en cualquier hosting (o empaquetar con Capacitor). Requiere conexión a internet porque usa CDNs para Tailwind, iconos y utilidades. La guía completa está en [`API.md`](./API.md).
