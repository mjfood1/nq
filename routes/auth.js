const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const router = express.Router();
const { requiereLogin, requiereAdmin } = require('../middleware/auth'); 

router.get('/login', (req, res) => {
    if (req.session.usuario) {
        return res.redirect('/dashboard');
    }
    res.render('login', {
      dynamicKey: Math.floor(100000 + Math.random() * 900000)
    });
});

router.post('/login', async (req, res) => {
    try {
        const { telefono, pin } = req.body;

        if (!telefono || !pin) {
            req.session.error = 'Teléfono y PIN son requeridos';
            return res.redirect('/login');
        }

        const telefonoLimpio = telefono.replace(/\s/g, '');
        const usuario = await User.findOne({ telefono: telefonoLimpio });
        
        if (!usuario) {
            req.session.error = 'Número de teléfono no registrado';
            return res.redirect('/login');
        }

        const pinValido = await bcrypt.compare(pin, usuario.pin);
        if (!pinValido) {
            req.session.error = 'PIN incorrecto';
            return res.redirect('/login');
        }

        req.session.usuario = {
            id: usuario._id,
            nombre: usuario.nombre,
            telefono: usuario.telefono,
            saldo: usuario.saldo,
            role: usuario.role
        };
        req.session.createdAt = Date.now();

        const redirectUrl = req.session.returnTo || '/dashboard';
        delete req.session.returnTo; 

        req.session.success = `¡Bienvenido ${usuario.nombre}!`;
        res.redirect(redirectUrl);

    } catch (error) {
        console.error('Error en login:', error);
        req.session.error = 'Error al iniciar sesión';
        res.redirect('/login');
    }
});

router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Error cerrando sesión:', err);
        }
        res.clearCookie('connect.sid');
        res.redirect('/login');
    });
});

router.get('/admin/registro', requiereLogin, requiereAdmin, (req, res) => {
    res.render('registro-usuario');
});

router.post('/admin/registro', requiereLogin, requiereAdmin, async (req, res) => {
    try {
        const { nombre, segundoNombre, apellido, segundoApellido, telefono, pin, saldoInicial } = req.body;

        const existeUsuario = await User.findOne({ telefono });
        if (existeUsuario) {
            req.session.error = 'El número de teléfono ya está registrado';
            return res.redirect('/admin/registro');
        }

        const salt = await bcrypt.genSalt(10);
        const pinHash = await bcrypt.hash(pin || '6951', salt);

        const nuevoUsuario = new User({
            nombre,
            segundoNombre: segundoNombre || '',
            apellido,
            segundoApellido: segundoApellido || '',
            telefono,
            pin: pinHash,
            saldo: saldoInicial || 0
        });

        await nuevoUsuario.save();

        req.session.success = `Usuario ${telefono} registrado exitosamente`;
        res.redirect('/admin/registro');

    } catch (error) {
        console.error('Error registrando usuario:', error);
        req.session.error = 'Error al registrar usuario';
        res.redirect('/admin/registro');
    }
});

router.post('/buscar-usuario', async (req, res) => {
    try {
        const { telefono } = req.body;
        
        const usuario = await User.findOne({ 
            telefono
            //_id: { $ne: req.session.usuario.id }
        }).lean();

        if (!usuario) {
            return res.json({ 
                success: false, 
                message: 'Usuario no encontrado' 
            });
        }

        res.json({
            success: true,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                telefono: usuario.telefono
            }
        });

    } catch (error) {
        console.error('Error buscando usuario:', error);
        res.json({ 
            success: false, 
            message: 'Error al buscar usuario: ' + error.message 
        });
    }
});

module.exports = router;