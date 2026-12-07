/**
 * Configuracion del frontend estatico.
 *
 * IMPORTANTE: cambia API_BASE_URL por la URL publica de tu backend,
 * incluyendo /api/v1. Ejemplo:
 *   https://mi-backend.onrender.com/api/v1
 *
 * Tambien puedes sobreescribirla sin tocar el codigo con:
 *   localStorage.setItem('nq_api_base', 'https://mi-backend.com/api/v1')
 */
(function () {
    const DEFAULT_API = 'https://e5c3a8495ff8aa37-38-210-185-86.serveousercontent.com/api/v1';
    const override = (function () {
        try {
            return localStorage.getItem('nq_api_base');
        } catch (error) {
            return null;
        }
    })();

    window.APP_CONFIG = {
        API_BASE_URL: String(override || DEFAULT_API).replace(/\/+$/, ''),
        APP_NAME: 'Demo Wallet',
        IS_CONFIGURED: !/TU-BACKEND\.com/i.test(String(override || DEFAULT_API))
    };

    if (!window.APP_CONFIG.IS_CONFIGURED) {
        console.warn(
            '[Billetera NQ] Configura la URL real del backend en frontend/public/js/config.js ' +
            '(API_BASE_URL) antes de usar la app.'
        );
    }
})();
