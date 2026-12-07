const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../../models/User');
const RefreshToken = require('../../models/RefreshToken');
const { requireAuth } = require('../../middleware/auth');
const { authLimiter } = require('../../middleware/rateLimit');
const asyncHandler = require('../../middleware/asyncHandler');
const {
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken,
    hashToken,
    getExpiration,
    isSessionExpired,
    MAX_SESSION_SECONDS
} = require('../../utils/tokens');
const { publicUser } = require('../../utils/serializers');

const router = express.Router();

async function createSessionTokens(usuario, authTime) {
    const accessToken = signAccessToken(usuario, authTime);
    const { token: refreshToken, expiresAt } = signRefreshToken(usuario, authTime);

    await RefreshToken.create({
        usuario: usuario._id,
        tokenHash: hashToken(refreshToken),
        expiresAt
    });

    return {
        accessToken,
        refreshToken,
        accessTokenExpiresAt: getExpiration(accessToken),
        refreshTokenExpiresAt: expiresAt,
        sessionExpiresAt: new Date((authTime + MAX_SESSION_SECONDS) * 1000)
    };
}

router.post('/check-phone', authLimiter, asyncHandler(async (req, res) => {
    const telefono = String(req.body.telefono || '').replace(/\s/g, '');

    if (!telefono) {
        return res.status(400).json({ success: false, error: 'Teléfono requerido' });
    }

    const existe = await User.exists({ telefono });

    res.json({ success: true, exists: Boolean(existe) });
}));

router.post('/login', authLimiter, asyncHandler(async (req, res) => {
    const { telefono, pin } = req.body;

    if (!telefono || !pin) {
        return res.status(400).json({ success: false, error: 'Teléfono y PIN son requeridos' });
    }

    const telefonoLimpio = String(telefono).replace(/\s/g, '');
    const usuario = await User.findOne({ telefono: telefonoLimpio });

    if (!usuario) {
        return res.status(401).json({ success: false, error: 'Teléfono o PIN incorrectos' });
    }

    const pinValido = await bcrypt.compare(String(pin), usuario.pin);

    if (!pinValido) {
        return res.status(401).json({ success: false, error: 'Teléfono o PIN incorrectos' });
    }

    const authTime = Math.floor(Date.now() / 1000);
    const tokens = await createSessionTokens(usuario, authTime);

    res.json({
        success: true,
        ...tokens,
        user: publicUser(usuario)
    });
}));

router.post('/refresh', asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(400).json({ success: false, error: 'Refresh token requerido' });
    }

    let payload;

    try {
        payload = verifyRefreshToken(refreshToken);
    } catch (error) {
        return res.status(401).json({ success: false, error: 'Refresh token inválido o expirado' });
    }

    if (isSessionExpired(payload)) {
        return res.status(401).json({ success: false, error: 'Sesión expirada. Inicia sesión de nuevo.' });
    }

    const stored = await RefreshToken.findOneAndUpdate(
        {
            tokenHash: hashToken(refreshToken),
            usuario: payload.sub,
            revokedAt: null,
            expiresAt: { $gt: new Date() }
        },
        { $set: { revokedAt: new Date() } },
        { returnDocument: 'before' }
    );

    if (!stored) {
        return res.status(401).json({ success: false, error: 'Refresh token inválido o expirado' });
    }

    const usuario = await User.findById(payload.sub);

    if (!usuario) {
        return res.status(401).json({ success: false, error: 'Usuario no encontrado' });
    }

    const tokens = await createSessionTokens(usuario, Number(payload.auth_time));

    res.json({
        success: true,
        ...tokens,
        user: publicUser(usuario)
    });
}));

router.post('/logout', asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    if (refreshToken) {
        await RefreshToken.updateOne(
            { tokenHash: hashToken(refreshToken) },
            { $set: { revokedAt: new Date() } }
        );
    }

    res.json({ success: true, message: 'Sesión cerrada' });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
    const usuario = await User.findById(req.user.id);

    if (!usuario) {
        return res.status(401).json({ success: false, error: 'Usuario no encontrado' });
    }

    res.json({ success: true, user: publicUser(usuario) });
}));

module.exports = router;
