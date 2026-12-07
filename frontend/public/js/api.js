/**
 * Cliente de la API v1 con JWT (access + refresh).
 * Expone window.NQApi.
 */
(function () {
    const BASE = (window.APP_CONFIG && window.APP_CONFIG.API_BASE_URL) || '';
    const TOKENS_KEY = 'nq_tokens';
    const LOGIN_PAGE = '/index.html';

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

    async function rawRequest(path, options) {
        if (window.APP_CONFIG && window.APP_CONFIG.IS_CONFIGURED === false) {
            throw new Error(
                'Falta configurar la URL del backend en frontend/public/js/config.js'
            );
        }

        const response = await fetch(BASE + path, options);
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
        if (window.APP_CONFIG && window.APP_CONFIG.IS_CONFIGURED === false) {
            throw new Error(
                'Falta configurar la URL del backend en frontend/public/js/config.js'
            );
        }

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

    window.NQApi = {
        baseUrl: BASE,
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
