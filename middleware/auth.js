const { verifyAccessToken, isSessionExpired } = require('../utils/tokens');

function getBearerToken(req) {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme && scheme.toLowerCase() === 'bearer' && token) {
        return token;
    }
    return null;
}

const requireAuth = (req, res, next) => {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({
            success: false,
            error: 'Token de acceso requerido'
        });
    }

    try {
        const payload = verifyAccessToken(token);

        if (isSessionExpired(payload)) {
            return res.status(401).json({
                success: false,
                error: 'Sesión expirada. Inicia sesión de nuevo.'
            });
        }

        req.user = {
            id: payload.sub,
            role: payload.role,
            authTime: Number(payload.auth_time)
        };

        next();
    } catch (error) {
        const expired = error.name === 'TokenExpiredError';
        return res.status(401).json({
            success: false,
            error: expired ? 'Token expirado' : 'Token inválido'
        });
    }
};

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            error: 'Acceso no autorizado'
        });
    }
    next();
};

module.exports = { requireAuth, requireAdmin };
