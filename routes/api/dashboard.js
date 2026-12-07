const express = require('express');
const User = require('../../models/User');
const Transaction = require('../../models/Transaction');
const QRTransaction = require('../../models/QRTransaction');
const asyncHandler = require('../../middleware/asyncHandler');
const {
    publicUser,
    serializeTransferMovement,
    serializeQRMovement
} = require('../../utils/serializers');

const router = express.Router();

router.get('/', asyncHandler(async (req, res) => {
    const usuario = await User.findById(req.user.id);

    if (!usuario) {
        return res.status(401).json({ success: false, error: 'Usuario no encontrado' });
    }

    const [transferencias, pagosQR] = await Promise.all([
        Transaction.find({
            $or: [
                { emisor: usuario._id },
                { receptor: usuario._id }
            ]
        }).sort({ fecha: -1 }).limit(5).lean(),
        QRTransaction.find({ emisor: usuario._id }).sort({ fecha: -1 }).limit(5).lean()
    ]);

    const movimientos = [
        ...transferencias.map((t) => serializeTransferMovement(t, usuario._id)),
        ...pagosQR.map((t) => serializeQRMovement(t))
    ]
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
        .slice(0, 5);

    res.json({
        success: true,
        user: publicUser(usuario),
        movements: movimientos
    });
}));

module.exports = router;
