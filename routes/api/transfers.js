const express = require('express');
const mongoose = require('mongoose');
const User = require('../../models/User');
const Transaction = require('../../models/Transaction');
const QRTransaction = require('../../models/QRTransaction');
const SavedQR = require('../../models/SavedQR');
const asyncHandler = require('../../middleware/asyncHandler');
const {
    buildTransferReceipt,
    buildQRReceipt
} = require('../../utils/serializers');

const router = express.Router();

router.post('/', asyncHandler(async (req, res) => {
    const { telefonoDestino, monto, mensaje } = req.body;
    const montoNumerico = Number(monto);

    if (!Number.isInteger(montoNumerico) || montoNumerico < 100) {
        return res.status(400).json({
            success: false,
            error: 'El monto mínimo es $100 y debe ser un número entero'
        });
    }

    const telefonoLimpio = String(telefonoDestino || '').replace(/\s/g, '');

    if (!telefonoLimpio) {
        return res.status(400).json({ success: false, error: 'Teléfono destino requerido' });
    }

    const mensajeFinal = String(mensaje || '').slice(0, 50);

    const emisor = await User.findById(req.user.id);

    if (!emisor) {
        return res.status(401).json({ success: false, error: 'Usuario no encontrado' });
    }

    const receptor = await User.findOne({ telefono: telefonoLimpio });

    if (!receptor) {
        return res.status(404).json({ success: false, error: 'Usuario destino no encontrado' });
    }

    if (emisor.telefono === telefonoLimpio) {
        return res.status(400).json({ success: false, error: 'No puedes transferirte a ti mismo' });
    }

    let emisorActualizado = null;
    let receptorActualizado = null;

    try {
        emisorActualizado = await User.findOneAndUpdate(
            { _id: emisor._id, saldo: { $gte: montoNumerico } },
            { $inc: { saldo: -montoNumerico } },
            { returnDocument: 'after' }
        );

        if (!emisorActualizado) {
            return res.status(400).json({ success: false, error: 'Saldo insuficiente' });
        }

        receptorActualizado = await User.findByIdAndUpdate(
            receptor._id,
            { $inc: { saldo: montoNumerico } },
            { returnDocument: 'after' }
        );

        if (!receptorActualizado) {
            throw new Error('No se pudo acreditar al receptor');
        }

        const transferencia = await Transaction.create({
            emisor: emisor._id,
            emisorTelefono: emisor.telefono,
            emisorNombre: emisor.nombre,
            emisorSegundoNombre: emisor.segundoNombre || '',
            emisorApellido: emisor.apellido,
            emisorSegundoApellido: emisor.segundoApellido || '',

            receptor: receptor._id,
            receptorTelefono: receptor.telefono,
            receptorNombre: receptor.nombre,
            receptorSegundoNombre: receptor.segundoNombre || '',
            receptorApellido: receptor.apellido,
            receptorSegundoApellido: receptor.segundoApellido || '',

            monto: montoNumerico,
            mensaje: mensajeFinal
        });

        res.status(201).json({
            success: true,
            balance: emisorActualizado.saldo,
            transfer: {
                referencia: transferencia.referencia,
                monto: transferencia.monto,
                fecha: transferencia.fecha
            },
            receipt: buildTransferReceipt(transferencia, true)
        });
    } catch (error) {
        if (receptorActualizado) {
            await User.findByIdAndUpdate(
                receptor._id,
                { $inc: { saldo: -montoNumerico } }
            ).catch((rollbackError) => {
                console.error('Error revirtiendo saldo del receptor:', rollbackError);
            });
        }

        if (emisorActualizado) {
            await User.findByIdAndUpdate(
                emisor._id,
                { $inc: { saldo: montoNumerico } }
            ).catch((rollbackError) => {
                console.error('Error revirtiendo saldo del emisor:', rollbackError);
            });
        }

        throw error;
    }
}));

router.post('/qr', asyncHandler(async (req, res) => {
    const { tipo, monto, mensaje, qrId, telefono, llave, bancoDestino } = req.body;

    if (!['wallet', 'breb'].includes(tipo)) {
        return res.status(400).json({ success: false, error: 'Tipo de QR inválido' });
    }

    const montoNumerico = Number(monto);

    if (!Number.isInteger(montoNumerico) || montoNumerico < 100) {
        return res.status(400).json({
            success: false,
            error: 'El monto mínimo es $100 y debe ser un número entero'
        });
    }

    if (!mongoose.Types.ObjectId.isValid(qrId)) {
        return res.status(400).json({ success: false, error: 'QR inválido' });
    }

    if (tipo === 'breb' && (!llave || !bancoDestino)) {
        return res.status(400).json({ success: false, error: 'Datos de Bre-B incompletos' });
    }

    const mensajeFinal = String(mensaje || '').slice(0, 50);

    const emisor = await User.findById(req.user.id);

    if (!emisor) {
        return res.status(401).json({ success: false, error: 'Usuario no encontrado' });
    }

    const qrRegistrado = await SavedQR.findOne({
        _id: qrId,
        usuario: emisor._id,
        activo: true
    });

    if (!qrRegistrado) {
        return res.status(404).json({ success: false, error: 'QR no encontrado' });
    }

    let emisorActualizado = null;

    try {
        emisorActualizado = await User.findOneAndUpdate(
            { _id: emisor._id, saldo: { $gte: montoNumerico } },
            { $inc: { saldo: -montoNumerico } },
            { returnDocument: 'after' }
        );

        if (!emisorActualizado) {
            return res.status(400).json({ success: false, error: 'Saldo insuficiente' });
        }

        const transaction = await QRTransaction.create({
            emisor: emisor._id,
            tipo,
            qrUsado: {
                qrData: qrRegistrado.qrData,
                nombre: qrRegistrado.nombre,
                tipo: qrRegistrado.tipo
            },
            monto: montoNumerico,
            numeroEmisor: emisor.telefono,
            mensaje: mensajeFinal,
            ...(tipo === 'wallet'
                ? { telefonoDestino: telefono || '00002' }
                : { llave, bancoDestino })
        });

        await SavedQR.updateOne(
            { _id: qrRegistrado._id },
            { $inc: { vecesUsado: 1 }, $set: { ultimoUso: new Date() } }
        ).catch((error) => {
            console.error('No se pudo actualizar el uso del QR:', error);
        });

        res.status(201).json({
            success: true,
            balance: emisorActualizado.saldo,
            transfer: {
                referencia: transaction.referencia,
                monto: transaction.monto,
                fecha: transaction.fecha
            },
            receipt: buildQRReceipt(transaction)
        });
    } catch (error) {
        if (emisorActualizado) {
            await User.findByIdAndUpdate(
                emisor._id,
                { $inc: { saldo: montoNumerico } }
            ).catch((rollbackError) => {
                console.error('Error revirtiendo saldo del emisor:', rollbackError);
            });
        }

        throw error;
    }
}));

module.exports = router;
