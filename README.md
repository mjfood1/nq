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

- **Backend:** Node.js, Express.js.
- **Base de Datos:** MongoDB con Mongoose.
- **Frontend:** EJS (Embedded JavaScript), Tailwind CSS, Vanilla JS.
- **Seguridad:** Bcryptjs para hashing de contraseñas y Express-session para gestión de sesiones seguras.
- **Utilidades:** 
  - `Moment-timezone` para manejo preciso de fechas.
  - `Html2canvas` para la generación de comprobantes en imagen.
  - `Lucide Icons` para la iconografía moderna.

## 📁 Estructura del Proyecto

- `app.js`: Punto de entrada de la aplicación y configuración de middleware.
- `models/`: Esquemas de Mongoose (`User`, `Transaction`, `QRTransaction`, `SavedQR`).
- `routes/`: Definición de rutas modulares (`auth`, `bank`, `qr`).
- `middleware/`: Protección de rutas y validación de sesiones.
- `views/`: Plantillas EJS para el frontend.
- `public/`: Archivos estáticos (CSS, JS, Imágenes, Fuentes, PWA Manifest).
  - `assets/icons/`: Iconografía genérica de la marca (ej. `wallet-brand.svg`).

## ⚙️ Configuración y Ejecución

1. **Requisitos:** Node.js y MongoDB.
2. **Variables de Entorno:** Crear un archivo `.env` con:
   ```env
   PORT=3000
   MONGODB_URI=tu_uri_de_mongodb
   SECRET_SESSION_KEY=una_clave_secreta_personalizada
   ```
3. **Instalación:**
   ```bash
   npm install
   ```
4. **Ejecución:**
   ```bash
   npm start
   ```

## 📱 PWA
La aplicación está optimizada como PWA, incluyendo un `manifest.json` personalizado y un Service Worker (`sw.js`) para una experiencia de usuario fluida y nativa en dispositivos móviles.
