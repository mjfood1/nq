const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const ACCESS_SECRET = process.env.JWT_SECRET || process.env.SECRET_SESSION_KEY || 'dev_access_secret_change_me';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || ACCESS_SECRET;
const ACCESS_TTL = process.env.JWT_ACCESS_TTL || '4m';
const REFRESH_TTL = process.env.JWT_REFRESH_TTL || '5m';
const MAX_SESSION_SECONDS = Number(process.env.JWT_MAX_SESSION_SECONDS) || 10 * 60;

function signAccessToken(usuario, authTime) {
    return jwt.sign(
        {
            sub: usuario._id.toString(),
            role: usuario.role,
            type: 'access',
            auth_time: authTime
        },
        ACCESS_SECRET,
        { expiresIn: ACCESS_TTL }
    );
}

function signRefreshToken(usuario, authTime) {
    const token = jwt.sign(
        {
            sub: usuario._id.toString(),
            type: 'refresh',
            auth_time: authTime,
            jti: crypto.randomUUID()
        },
        REFRESH_SECRET,
        { expiresIn: REFRESH_TTL }
    );

    const decoded = jwt.decode(token);
    return { token, expiresAt: new Date(decoded.exp * 1000) };
}

function verifyAccessToken(token) {
    const payload = jwt.verify(token, ACCESS_SECRET);
    if (payload.type !== 'access') {
        throw new Error('Token inválido');
    }
    return payload;
}

function verifyRefreshToken(token) {
    const payload = jwt.verify(token, REFRESH_SECRET);
    if (payload.type !== 'refresh') {
        throw new Error('Token inválido');
    }
    return payload;
}

function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

function getExpiration(token) {
    const decoded = jwt.decode(token);
    return decoded && decoded.exp ? new Date(decoded.exp * 1000) : null;
}

function isSessionExpired(payload) {
    const authTime = Number(payload.auth_time);
    if (!Number.isFinite(authTime)) {
        return true;
    }
    return Date.now() / 1000 - authTime > MAX_SESSION_SECONDS;
}

module.exports = {
    signAccessToken,
    signRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
    hashToken,
    getExpiration,
    isSessionExpired,
    MAX_SESSION_SECONDS
};
