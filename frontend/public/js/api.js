/**
 * Cliente de la API v1 con JWT (access + refresh).
 * Resuelve la URL base desde el JSON de bootstrap y expone window.NQApi.
 */
(function () {
    const CONFIG = window.APP_CONFIG || {};
    const BOOTSTRAP_URL = String(CONFIG.BOOTSTRAP_URL || '').trim();
    const FALLBACK_API = normalize(CONFIG.FALLBACK_API_URL || CONFIG.API_BASE_URL || '');
    const ALLOWED_HOSTS = Array.isArray(CONFIG.ALLOWED_API_HOSTS)
        ? CONFIG.ALLOWED_API_HOSTS.map((host) => String(host).toLowerCase().trim()).filter(Boolean)
        : [];
    const ALLOWED_DOMAINS = Array.isArray(CONFIG.ALLOWED_API_DOMAINS)
        ? CONFIG.ALLOWED_API_DOMAINS.map((domain) => String(domain).toLowerCase().trim().replace(/^\.+/, '')).filter(Boolean)
        : [];
    const CACHE_KEY = 'nq_api_base_cache';
    const CACHE_TTL = Number(CONFIG.BOOTSTRAP_CACHE_TTL_MS) || 5 * 60 * 1000;
    const BOOTSTRAP_TIMEOUT_MS = Number(CONFIG.BOOTSTRAP_TIMEOUT_MS) || 8000;
    const TOKENS_KEY = 'nq_tokens';
    const LOGIN_PAGE = '/index.html';

    let BASE = '';
    let resolving = null;
    let lastForcedDiscovery = 0;

    if (!Array.isArray(CONFIG.ANNOUNCEMENTS)) {
        CONFIG.ANNOUNCEMENTS = [];
    }

    function normalize(url) {
        return String(url || '').trim().replace(/\/+$/, '');
    }

    function parseUrl(value) {
        try {
            return new URL(normalize(value));
        } catch (error) {
            return null;
        }
    }

    function isHttpsApiBase(value) {
        const parsed = parseUrl(value);

        if (!parsed) {
            return false;
        }

        if (parsed.username || parsed.password) {
            return false;
        }

        const local = parsed.hostname === 'localhost' ||
            parsed.hostname === '127.0.0.1' ||
            parsed.hostname === '[::1]';

        if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) {
            return false;
        }

        if (parsed.search || parsed.hash) {
            return false;
        }

        if (!parsed.pathname.replace(/\/+$/, '').startsWith('/api/')) {
            return false;
        }

        return true;
    }

    function isAllowedApiBase(value) {
        if (!isHttpsApiBase(value)) {
            return false;
        }

        const parsed = parseUrl(value);
        const host = parsed.hostname.toLowerCase();

        if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') {
            return true;
        }

        return ALLOWED_HOSTS.includes(host) ||
            ALLOWED_DOMAINS.some((domain) => host === domain || host.endsWith('.' + domain));
    }

    function getManualBase() {
        if (!CONFIG.MANUAL_OVERRIDE) {
            return '';
        }

        const manual = normalize(CONFIG.API_BASE_URL);

        if (!manual || !isHttpsApiBase(manual)) {
            console.warn('[Billetera NQ] Override de API invalido; se ignora.');
            return '';
        }

        return manual;
    }

    function readCache() {
        try {
            return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
        } catch (error) {
            return null;
        }
    }

    function writeCache(url, data) {
        try {
            const payload = { url, ts: Date.now() };

            if (data && typeof data === 'object') {
                payload.maintenance = data.maintenance === true;
                payload.message = String(data.message || '').trim();
                payload.announcements = Array.isArray(data.announcements) ? data.announcements : [];
            }

            localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
        } catch (error) {
            /* ignore */
        }
    }

    function safeHttpsUrl(value) {
        const raw = String(value || '').trim();

        if (!raw) {
            return '';
        }

        try {
            const parsed = new URL(raw);
            return parsed.protocol === 'https:' ? parsed.href : '';
        } catch (error) {
            return '';
        }
    }

    function normalizeAnnouncements(value) {
        if (!Array.isArray(value)) {
            return [];
        }

        const now = Date.now();

        return value
            .map((item, index) => {
                if (!item || typeof item !== 'object' || item.active === false) {
                    return null;
                }

                const title = String(item.title || '').trim();
                const message = String(item.message || '').trim();
                const image = safeHttpsUrl(item.image);
                const buttonUrl = safeHttpsUrl(item.buttonUrl);
                const buttonText = String(item.buttonText || '').trim();
                const startAt = item.startAt ? Date.parse(item.startAt) : NaN;
                const endAt = item.endAt ? Date.parse(item.endAt) : NaN;

                if (!title && !message && !image) {
                    return null;
                }

                if (!Number.isNaN(startAt) && now < startAt) {
                    return null;
                }

                if (!Number.isNaN(endAt) && now > endAt) {
                    return null;
                }

                return {
                    id: String(item.id || `announcement-${index}`).trim(),
                    title,
                    message,
                    image,
                    buttonText: buttonText || (buttonUrl ? 'Ver más' : ''),
                    buttonUrl,
                    priority: Number(item.priority) || 0
                };
            })
            .filter(Boolean)
            .sort((a, b) => b.priority - a.priority);
    }

    function showMaintenance(message) {
        if (typeof window === 'undefined' || !window.location || !window.location.pathname) {
            return;
        }

        const path = window.location.pathname || '';

        if (path.endsWith('/offline.html')) {
            return;
        }

        const params = new URLSearchParams();
        params.set('maintenance', '1');

        if (message) {
            params.set('message', message);
        }

        window.location.href = '/offline.html?' + params.toString();
    }

    function applyBootstrapMeta(data) {
        if (!data || typeof data !== 'object') {
            return;
        }

        CONFIG.MAINTENANCE = data.maintenance === true;
        CONFIG.MAINTENANCE_MESSAGE = String(data.message || '').trim();
        CONFIG.ANNOUNCEMENTS = normalizeAnnouncements(data.announcements);

        if (CONFIG.MAINTENANCE) {
            showMaintenance(CONFIG.MAINTENANCE_MESSAGE);
        }

        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
            window.dispatchEvent(new CustomEvent('nq:config', {
                detail: {
                    maintenance: CONFIG.MAINTENANCE,
                    message: CONFIG.MAINTENANCE_MESSAGE,
                    announcements: getAnnouncements()
                }
            }));
        }
    }

    function getAnnouncements() {
        return Array.isArray(CONFIG.ANNOUNCEMENTS) ? CONFIG.ANNOUNCEMENTS.slice() : [];
    }

    async function discover() {
        if (!BOOTSTRAP_URL) {
            return null;
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), BOOTSTRAP_TIMEOUT_MS);

        try {
            const separator = BOOTSTRAP_URL.includes('?') ? '&' : '?';
            const url = BOOTSTRAP_URL + separator + '_=' + Date.now();
            const response = await fetch(url, {
                method: 'GET',
                headers: { Accept: 'application/json' },
                cache: 'no-store',
                signal: controller.signal
            });

            if (!response.ok) {
                return null;
            }

            const data = await response.json();

            if (!data || data.success === false) {
                return null;
            }

            const candidate = normalize(data.url);

            if (!isAllowedApiBase(candidate)) {
                console.warn('[Billetera NQ] El bootstrap devolvio una URL no permitida:', candidate);
                return null;
            }

            applyBootstrapMeta(data);
            writeCache(candidate, data);
            return candidate;
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.warn('[Billetera NQ] No se pudo leer el bootstrap:', error.message);
            }
            return null;
        } finally {
            clearTimeout(timer);
        }
    }

    async function resolveBase(force) {
        const manual = getManualBase();

        if (manual) {
            BASE = manual;
            return BASE;
        }

        if (BASE && !force) {
            return BASE;
        }

        if (resolving) {
            return resolving;
        }

        resolving = (async () => {
            const cached = readCache();
            const cachedUrl = cached && normalize(cached.url);
            const cachedAllowed = Boolean(cachedUrl && isAllowedApiBase(cachedUrl));
            const cachedFresh = Boolean(
                cachedAllowed &&
                cached &&
                cached.ts &&
                Date.now() - Number(cached.ts) < CACHE_TTL
            );

            if (cachedFresh && !force) {
                BASE = cachedUrl;
                applyBootstrapMeta(cached);

                // Refresca en segundo plano para que el siguiente arranque use el JSON actualizado.
                discover().then((url) => {
                    if (url) {
                        BASE = url;
                    }
                }).catch(() => {});

                return BASE;
            }

            const discovered = await discover();

            if (discovered) {
                BASE = discovered;
                return BASE;
            }

            if (cachedAllowed) {
                BASE = cachedUrl;
                CONFIG.ANNOUNCEMENTS = normalizeAnnouncements(cached.announcements);
                return BASE;
            }

            if (FALLBACK_API && isAllowedApiBase(FALLBACK_API)) {
                BASE = FALLBACK_API;
                return BASE;
            }

            throw new Error('No se pudo obtener la URL del backend');
        })().finally(() => {
            resolving = null;
        });

        return resolving;
    }

    async function fetchJson(url, options) {
        const response = await fetch(url, options);
        const text = await response.text();
        let data = null;

        if (text) {
            try {
                data = JSON.parse(text);
            } catch (error) {
                data = { raw: text };
            }
        }

        return { response, data };
    }

    async function rawRequest(path, options, retry = true) {
        const base = await resolveBase();

        try {
            return await fetchJson(base + path, options);
        } catch (error) {
            if (!retry || navigator.onLine === false) {
                throw error;
            }

            const now = Date.now();

            if (now - lastForcedDiscovery < 30000) {
                throw error;
            }

            lastForcedDiscovery = now;

            // Si el backend se movio, el JSON de bootstrap puede traer la nueva URL.
            const next = await resolveBase(true).catch(() => '');

            if (next && next !== base) {
                return fetchJson(next + path, options);
            }

            throw error;
        }
    }

    function getTokens() {
        try {
            return JSON.parse(localStorage.getItem(TOKENS_KEY) || 'null');
        } catch (error) {
            return null;
        }
    }

    function setTokens(tokens) {
        try {
            localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens || {}));
        } catch (error) {
            console.error('No se pudieron guardar los tokens:', error);
        }
    }

    function clearTokens() {
        try {
            localStorage.removeItem(TOKENS_KEY);
        } catch (error) {
            /* ignore */
        }
    }

    function getAccessToken() {
        const tokens = getTokens();
        return tokens && tokens.accessToken ? tokens.accessToken : null;
    }

    function getRefreshToken() {
        const tokens = getTokens();
        return tokens && tokens.refreshToken ? tokens.refreshToken : null;
    }

    function getUser() {
        const tokens = getTokens();
        return tokens && tokens.user ? tokens.user : null;
    }

    let refreshPromise = null;

    async function refreshTokens() {
        if (refreshPromise) {
            return refreshPromise;
        }

        refreshPromise = (async () => {
            const refreshToken = getRefreshToken();

            if (!refreshToken) {
                return false;
            }

            try {
                const { response, data } = await rawRequest('/auth/refresh', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ refreshToken })
                });

                if (response.ok && data && data.success && data.accessToken) {
                    setTokens({
                        accessToken: data.accessToken,
                        refreshToken: data.refreshToken,
                        user: data.user
                    });
                    return true;
                }
            } catch (error) {
                console.error('Error renovando token:', error);
            }

            clearTokens();
            return false;
        })();

        try {
            return await refreshPromise;
        } finally {
            refreshPromise = null;
        }
    }

    function redirectToLogin() {
        const path = window.location.pathname || '';
        if (path === '/' || path.endsWith('/index.html')) {
            return;
        }
        window.location.href = LOGIN_PAGE;
    }

    async function request(path, options = {}, retry = true) {
        const headers = Object.assign({}, options.headers || {});
        const accessToken = getAccessToken();

        if (accessToken) {
            headers.Authorization = 'Bearer ' + accessToken;
        }

        if (options.body && !headers['Content-Type']) {
            headers['Content-Type'] = 'application/json';
        }

        let result;

        try {
            result = await rawRequest(path, Object.assign({}, options, { headers }));
        } catch (error) {
            const networkError = new Error('No hay conexion con el servidor');
            networkError.cause = error;
            throw networkError;
        }

        const { response, data } = result;

        if (response.status === 401 && retry && getRefreshToken()) {
            const refreshed = await refreshTokens();

            if (refreshed) {
                return request(path, options, false);
            }

            clearTokens();
            redirectToLogin();
            throw new Error('Sesion expirada. Inicia sesion de nuevo.');
        }

        if (!response.ok) {
            const message = (data && (data.error || data.message)) || 'Error del servidor';
            const apiError = new Error(message);
            apiError.status = response.status;
            apiError.data = data;
            throw apiError;
        }

        return data;
    }

    function requireAuth() {
        if (!getAccessToken() && !getRefreshToken()) {
            redirectToLogin();
            return false;
        }
        return true;
    }

    async function logout() {
        const refreshToken = getRefreshToken();

        if (refreshToken) {
            try {
                await rawRequest('/auth/logout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ refreshToken })
                });
            } catch (error) {
                /* ignore */
            }
        }

        clearTokens();
        window.location.href = LOGIN_PAGE;
    }

    function formatCOP(value, decimals = 2) {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        }).format(Number(value) || 0);
    }

    function formatPhone(phone) {
        const clean = String(phone || '').replace(/\D/g, '');
        if (clean.length === 10) {
            return clean.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
        }
        return phone || '';
    }

    if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible' && BASE) {
                resolveBase(true).catch(() => {});
            }
        });
    }

    // Resuelve el backend apenas carga la pagina para aplicar mantenimiento
    // y anuncios aunque el usuario todavia no haya hecho ninguna peticion.
    if (typeof window !== 'undefined') {
        resolveBase().catch(() => {});
    }

    window.NQApi = {
        get baseUrl() {
            return BASE;
        },
        get bootstrapUrl() {
            return BOOTSTRAP_URL;
        },
        getAnnouncements,
        resolveBase,
        refreshBase() {
            return resolveBase(true);
        },
        request,
        rawRequest,
        getTokens,
        setTokens,
        clearTokens,
        getAccessToken,
        getRefreshToken,
        getUser,
        refreshTokens,
        requireAuth,
        logout,
        redirectToLogin,
        formatCOP,
        formatPhone
    };
})();
