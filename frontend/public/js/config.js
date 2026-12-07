/**
 * Configuracion del frontend estatico.
 *
 * BOOTSTRAP_URL es el JSON publico que indica la URL del backend.
 * API_BASE_URL se usa como respaldo si el bootstrap no responde.
 *
 * Para una emergencia tambien se puede sobreescribir localmente con:
 *   localStorage.setItem('nq_api_base', 'https://api.ejemplo.com/api/v1')
 */
(function () {
    const DEFAULT_API = 'https://demo-glar.onrender.com/api/v1';
    const BOOTSTRAP_URL = 'https://mjfood1.github.io/nq-config/backend.json';

    const override = (function () {
        try {
            return localStorage.getItem('nq_api_base');
        } catch (error) {
            return null;
        }
    })();

    const manual = override ? String(override).trim() : '';

    window.APP_CONFIG = {
        API_BASE_URL: String(manual || DEFAULT_API).replace(/\/+$/, ''),
        BOOTSTRAP_URL,
        FALLBACK_API_URL: DEFAULT_API,
        ALLOWED_API_HOSTS: ['demo-glar.onrender.com'],
        ALLOWED_API_DOMAINS: ['mejv.pro'],
        MANUAL_OVERRIDE: Boolean(manual),
        BOOTSTRAP_CACHE_TTL_MS: 5 * 60 * 1000,
        BOOTSTRAP_TIMEOUT_MS: 8000,
        APP_NAME: 'Demo Wallet',
        IS_CONFIGURED: true
    };
})();
