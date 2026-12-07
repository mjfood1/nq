const express = require('express');
const SavedQR = require('../../models/SavedQR');
const asyncHandler = require('../../middleware/asyncHandler');

const router = express.Router();

router.post('/search', asyncHandler(async (req, res) => {
    const qrData = String(req.body.qrData || '');

    if (!qrData) {
        return res.status(400).json({ success: false, error: 'Datos del QR requeridos' });
    }

    const qr = await SavedQR.findOne({
        qrData,
        usuario: req.user.id,
        activo: true
    }).lean();

    res.json({
        success: true,
        registered: Boolean(qr),
        qr: qr || null
    });
}));

router.post('/', asyncHandler(async (req, res) => {
    const { tipo, qrData, nombre, llave, bancoDestino, numeroEmisor } = req.body;

    if (!['wallet', 'breb'].includes(tipo)) {
        return res.status(400).json({ success: false, error: 'Tipo de QR inválido' });
    }

    if (!qrData || !nombre) {
        return res.status(400).json({ success: false, error: 'Datos del QR incompletos' });
    }

    if (tipo === 'breb' && (!llave || !bancoDestino)) {
        return res.status(400).json({ success: false, error: 'Datos de Bre-B incompletos' });
    }

    const existe = await SavedQR.findOne({
        qrData,
        usuario: req.user.id
    });

    if (existe) {
        return res.json({
            success: true,
            qrId: existe._id,
            message: 'QR ya existente'
        });
    }

    try {
        const nuevoQR = await SavedQR.create({
            usuario: req.user.id,
            tipo,
            qrData,
            nombre,
            ...(tipo === 'wallet'
                ? { walletData: { telefono: '00002' } }
                : { brebData: { llave, bancoDestino, numeroEmisor } })
        });

        res.status(201).json({
            success: true,
            qrId: nuevoQR._id,
            message: 'QR registrado exitosamente'
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, error: 'Este QR ya está registrado' });
        }
        throw error;
    }
}));

module.exports = router;
