const express = require('express');
const Transaction = require('../../models/Transaction');
const QRTransaction = require('../../models/QRTransaction');
const asyncHandler = require('../../middleware/asyncHandler');
const {
    buildTransferReceipt,
    buildQRReceipt
} = require('../../utils/serializers');

const router = express.Router();

router.get('/qr/:referencia', asyncHandler(async (req, res) => {
    const transaction = await QRTransaction.findOne({
        referencia: req.params.referencia,
        emisor: req.user.id
    });

    if (!transaction) {
        return res.status(404).json({ success: false, error: 'Comprobante no encontrado' });
    }

    res.json({ success: true, receipt: buildQRReceipt(transaction) });
}));

router.get('/:referencia', asyncHandler(async (req, res) => {
    const transferencia = await Transaction.findOne({
        referencia: req.params.referencia,
        $or: [
            { emisor: req.user.id },
            { receptor: req.user.id }
        ]
    });

    if (!transferencia) {
        return res.status(404).json({ success: false, error: 'Comprobante no encontrado' });
    }

    const esEnvio = transferencia.emisor.toString() === req.user.id;

    res.json({
        success: true,
        receipt: buildTransferReceipt(transferencia, esEnvio)
    });
}));

module.exports = router;
