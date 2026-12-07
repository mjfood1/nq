const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../../models/User');
const asyncHandler = require('../../middleware/asyncHandler');
const { publicUser } = require('../../utils/serializers');

const router = express.Router();

router.post('/users', asyncHandler(async (req, res) => {
    const { nombre, segundoNombre, apellido, segundoApellido, telefono, pin, saldoInicial } = req.body;

    if (!nombre || !apellido) {
        return res.status(400).json({ success: false, error: 'Nombre y apellido son obligatorios' });
    }

    const telefonoLimpio = String(telefono || '').replace(/\s/g, '');

    if (!/^3\d{9}$/.test(telefonoLimpio)) {
        return res.status(400).json({ success: false, error: 'Número de teléfono inválido' });
    }

    const existe = await User.findOne({ telefono: telefonoLimpio });

    if (existe) {
        return res.status(409).json({ success: false, error: 'El número de teléfono ya está registrado' });
    }

    const pinFinal = pin ? String(pin) : '6951';

    if (!/^\d{4}$/.test(pinFinal)) {
        return res.status(400).json({ success: false, error: 'El PIN debe tener 4 dígitos' });
    }

    const saldo = Number(saldoInicial) || 0;

    if (saldo < 0) {
        return res.status(400).json({ success: false, error: 'El saldo inicial no puede ser negativo' });
    }

    const pinHash = await bcrypt.hash(pinFinal, 10);

    const nuevoUsuario = await User.create({
        nombre,
        segundoNombre: segundoNombre || '',
        apellido,
        segundoApellido: segundoApellido || '',
        telefono: telefonoLimpio,
        pin: pinHash,
        saldo,
        role: 'usuario'
    });

    res.status(201).json({ success: true, user: publicUser(nuevoUsuario) });
}));

module.exports = router;
