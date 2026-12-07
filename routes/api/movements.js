const express = require('express');
const moment = require('moment-timezone');
const Transaction = require('../../models/Transaction');
const QRTransaction = require('../../models/QRTransaction');
const asyncHandler = require('../../middleware/asyncHandler');
const {
    serializeTransferMovement,
    serializeQRMovement
} = require('../../utils/serializers');

const router = express.Router();

router.get('/', asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 7));
    const filter = String(req.query.filter || req.query.filtro || 'today');
    const search = String(req.query.search || '').trim().toLowerCase();

    const userId = req.user.id;

    const [transferencias, pagosQR] = await Promise.all([
        Transaction.find({
            $or: [
                { emisor: userId },
                { receptor: userId }
            ]
        }).lean(),
        QRTransaction.find({ emisor: userId }).lean()
    ]);

    let movimientos = [
        ...transferencias.map((t) => serializeTransferMovement(t, userId)),
        ...pagosQR.map((t) => serializeQRMovement(t))
    ].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    if (filter === 'today') {
        const hoy = moment().tz('America/Bogota').format('YYYY-MM-DD');
        movimientos = movimientos.filter((m) => (
            moment(m.fecha).tz('America/Bogota').format('YYYY-MM-DD') === hoy
        ));
    }

    if (search) {
        movimientos = movimientos.filter((m) => {
            const nombre = (m.nombreContacto || '').toLowerCase();
            const referencia = (m.referencia || '').toLowerCase();
            return nombre.includes(search) || referencia.includes(search);
        });
    }

    const total = movimientos.length;
    const start = (page - 1) * limit;
    const end = start + limit;
    const paginados = movimientos.slice(start, end);

    res.json({
        success: true,
        movements: paginados,
        page,
        limit,
        total,
        hasMore: end < total
    });
}));

module.exports = router;
