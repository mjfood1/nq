const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../../models/User');
const asyncHandler = require('../../middleware/asyncHandler');
const { publicUser } = require('../../utils/serializers');

const router = express.Router();

router.post('/search', asyncHandler(async (req, res) => {
    const telefono = String(req.body.telefono || '').replace(/\s/g, '');

    if (!telefono) {
        return res.status(400).json({ success: false, error: 'Teléfono requerido' });
    }

    const usuario = await User.findOne({
        telefono,
        _id: { $ne: req.user.id }
    }).lean();

    if (!usuario) {
        return res.status(404).json({ success: false, error: 'Usuario no encontrado' });
    }

    res.json({
        success: true,
        user: {
            id: usuario._id.toString(),
            nombre: usuario.nombre,
            segundoNombre: usuario.segundoNombre || '',
            apellido: usuario.apellido,
            segundoApellido: usuario.segundoApellido || '',
            telefono: usuario.telefono
        }
    });
}));

router.post('/transfer-recipient', asyncHandler(async (req, res) => {
    const { telefono, nombre, segundoNombre, apellido, segundoApellido } = req.body;

    if (!nombre || !apellido) {
        return res.status(400).json({ success: false, error: 'Los nombres y apellidos son obligatorios' });
    }

    const telefonoLimpio = String(telefono || '').replace(/\s/g, '');

    if (!/^3\d{9}$/.test(telefonoLimpio)) {
        return res.status(400).json({ success: false, error: 'Número de teléfono inválido' });
    }

    const existe = await User.findOne({ telefono: telefonoLimpio });

    if (existe) {
        return res.status(409).json({ success: false, error: 'El número ya está registrado' });
    }

    const pinHash = await bcrypt.hash('6951', 10);

    const nuevoUsuario = await User.create({
        nombre,
        segundoNombre: segundoNombre || '',
        apellido,
        segundoApellido: segundoApellido || '',
        telefono: telefonoLimpio,
        pin: pinHash,
        saldo: 0,
        role: 'usuario'
    });

    res.status(201).json({ success: true, user: publicUser(nuevoUsuario) });
}));

module.exports = router;
