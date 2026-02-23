const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const moment = require('moment-timezone');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const router = express.Router();
moment.locale('es');

router.get('/dashboard', async (req, res) => {
    try {
        // if (mongoose.connection.readyState !== 1) {
        //  throw new Error('Base de datos no disponible');
        // }

        const usuario = await User.findById(req.session.usuario.id);
        
        if (!usuario) {
            req.session.error = 'Usuario no encontrado';
            return res.redirect('/login');
        }

        req.session.usuario.saldo = usuario.saldo;
        
        const movimientos = await Transaction.find({
            $or: [
                { emisor: usuario._id },
                { receptor: usuario._id }
            ]
        })
        .sort({ fecha: -1 })
        .limit(5)
        .lean();

        res.render('dashboard', { 
            usuario: req.session.usuario,
            movimientos 
        });

    } catch (error) {
        console.error('Error cargando dashboard:', error);
        req.session.error = 'Error al cargar el dashboard: ' + error.message;
        res.redirect('/login');
    }
});

router.post('/buscar-usuario', async (req, res) => {
    try {
        const { telefono } = req.body;
        
        if (mongoose.connection.readyState !== 1) {
            return res.json({ 
                success: false, 
                message: 'Base de datos no disponible' 
            });
        }
        
        const usuario = await User.findOne({ 
            telefono,
            _id: { $ne: req.session.usuario.id }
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
                segundoNombre: usuario.segundoNombre || '',
                apellido: usuario.apellido,
                segundoApellido: usuario.segundoApellido || '',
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

router.get('/movimientos', async (req, res) => {
    try {
        const movimientos = await Transaction.find({
            $or: [
                { emisor: req.session.usuario.id },
                { receptor: req.session.usuario.id }
            ]
        })
        .sort({ fecha: -1 })
        .lean();

        const movimientosProcesados = movimientos.map(mov => {
            const esEnvio = mov.emisor.toString() === req.session.usuario.id;
            
            // Construir nombre completo según el caso
            let nombreCompleto = '';
            if (esEnvio) {
                // Para envíos: nombre completo del receptor
                const receptorPartes = [
                    mov.receptorNombre,
                    mov.receptorSegundoNombre,
                    mov.receptorApellido,
                    mov.receptorSegundoApellido
                ].filter(p => p && p.trim() !== '');
                nombreCompleto = receptorPartes.join(' ');
            } else {
                // Para recibos: nombre completo del emisor
                const emisorPartes = [
                    mov.emisorNombre,
                    mov.emisorSegundoNombre,
                    mov.emisorApellido,
                    mov.emisorSegundoApellido
                ].filter(p => p && p.trim() !== '');
                nombreCompleto = emisorPartes.join(' ');
            }
            
            return {
                ...mov,
                tipo: esEnvio ? 'Envío realizado' : 'Envío recibido',
                nombreContacto: nombreCompleto, // Nombre completo para movimientos
                telefonoContacto: esEnvio ? mov.receptorTelefono : mov.emisorTelefono,
                montoMostrar: esEnvio ? `- $${mov.monto}` : `+ $${mov.monto}`,
                emisor: mov.emisorTelefono,
                fecha: mov.fecha
            };
        });

        res.render('movimientos', { 
            usuario: req.session.usuario,
            movimientos: movimientosProcesados
        });

    } catch (error) {
        console.error('Error cargando movimientos:', error);
        req.session.error = 'Error al cargar movimientos';
        res.redirect('/dashboard');
    }
});

router.get('/comprobante', (req, res) => {
    if (!req.session.comprobante) {
        return res.redirect('/dashboard');
    }

    const comprobante = req.session.comprobante;
    const origen = req.query.origen || 'desconocido';
    
    const esEnvio = true;
    comprobante.tipo = esEnvio ? 'Envío realizado' : 'Envío recibido';
    
    res.render('comprobante', { 
        esEnvio: comprobante.tipo,
        comprobante,
        usuario: req.session.usuario,
        origen: origen
    });
});

router.get('/comprobante/:referencia', async (req, res) => {
    try {
        const { referencia } = req.params;
        
        const transferencia = await Transaction.findOne({ 
            referencia,
            $or: [
                { emisor: req.session.usuario.id },
                { receptor: req.session.usuario.id }
            ]
        });

        if (!transferencia) {
            req.session.error = 'Comprobante no encontrado';
            return res.redirect('/movimientos');
        }

        const esEnvio = transferencia.emisor.toString() === req.session.usuario.id;
        
        // Construir nombre completo para movimientos
        let nombreCompleto = '';
        if (esEnvio) {
            // Para envíos: mostramos el nombre completo del receptor
            const receptorPartes = [
                transferencia.receptorNombre,
                transferencia.receptorSegundoNombre,
                transferencia.receptorApellido,
                transferencia.receptorSegundoApellido
            ].filter(p => p && p.trim() !== '');
            nombreCompleto = receptorPartes.join(' ');
        } else {
            // Para recibos: mostramos el nombre completo del emisor
            const emisorPartes = [
                transferencia.emisorNombre,
                transferencia.emisorSegundoNombre,
                transferencia.emisorApellido,
                transferencia.emisorSegundoApellido
            ].filter(p => p && p.trim() !== '');
            nombreCompleto = emisorPartes.join(' ');
        }
        
        const fechaBogota = moment(transferencia.fecha).tz('America/Bogota');
        const fechaFormateada = {
            dia: fechaBogota.format('D'),
            mes: fechaBogota.format('MMMM'),
            año: fechaBogota.format('YYYY'),
            horas: fechaBogota.format('h'),
            minutos: fechaBogota.format('mm'),
            ampm: fechaBogota.format('A') === 'AM' ? 'a. m.' : 'p. m.'
        };
        
        const comprobante = {
            tipo: esEnvio ? 'Envío realizado' : 'Envío recibido',
            de: esEnvio ? 'Para' : 'De',
            receptorNombre: nombreCompleto, // Nombre completo desde movimientos
            receptorTelefono: esEnvio ? transferencia.receptorTelefono : transferencia.emisorTelefono,
            monto: transferencia.monto,
            fecha: fechaFormateada,
            referencia: transferencia.referencia,
            mensaje: transferencia.mensaje
        };

        res.render('comprobante', { 
            esEnvio,
            comprobante,
            usuario: req.session.usuario,
            origen: 'movimientos'
        });

    } catch (error) {
        console.error('Error cargando comprobante:', error);
        req.session.error = 'Error al cargar el comprobante';
        res.redirect('/movimientos');
    }
});

router.post('/crear-usuario-transferencia', async (req, res) => {
    try {
        const { telefono, nombre, segundoNombre, apellido, segundoApellido } = req.body;

        const existeUsuario = await User.findOne({ telefono });
        if (existeUsuario) {
            return res.json({ 
                success: false, 
                message: 'El número ya está registrado' 
            });
        }

        if (!nombre || !apellido) {
            return res.json({
                success: false,
                message: 'Los nombres y apellidos son obligatorios'
            });
        }

        if (!/^3\d{9}$/.test(telefono)) {
            return res.json({ 
                success: false, 
                message: 'Número de teléfono inválido' 
            });
        }

        const salt = await bcrypt.genSalt(10);
        const pinHash = await bcrypt.hash('6951', salt);
        const nuevoUsuario = new User({
            nombre: nombre,
            segundoNombre: segundoNombre || '',
            apellido: apellido,
            segundoApellido: segundoApellido || '',
            telefono: telefono,
            pin: pinHash,
            saldo: 0,
            fechaRegistro: moment().tz('America/Bogota').toDate(),
            rol: 'usuario'
        });

        await nuevoUsuario.save();

        console.log(`✅ Usuario creado manualmente: ${telefono} - ${nombre} ${apellido}`);

        res.json({
            success: true,
            message: 'Usuario creado exitosamente',
            usuario: {
                id: nuevoUsuario._id,
                nombre: nuevoUsuario.nombre,
                apellido: nuevoUsuario.apellido,
                telefono: nuevoUsuario.telefono
            }
        });

    } catch (error) {
        console.error('Error creando usuario:', error);
        res.json({ 
            success: false, 
            message: 'Error al crear usuario: ' + error.message 
        });
    }
});

router.post('/transferir', async (req, res) => {
    try {
        const { telefonoDestino, monto, mensaje } = req.body;
        const montoNumerico = Number(monto);

        if (montoNumerico < 100) {
            return res.status(400).json({ error: 'El monto mínimo es $100' });
        }

        const emisor = await User.findById(req.session.usuario.id);
        if (!emisor) {
            return res.status(404).json({ error: 'Usuario emisor no encontrado' });
        }

        const receptor = await User.findOne({ telefono: telefonoDestino });
        if (!receptor) {
            return res.status(404).json({ error: 'Usuario destino no encontrado' });
        }

        if (emisor.telefono === telefonoDestino) {
            return res.status(400).json({ error: 'No puedes transferirte a ti mismo' });
        }

        if (emisor.saldo < montoNumerico) {
            return res.status(400).json({ error: 'Saldo insuficiente' });
        }

        const emisorActualizado = await User.findByIdAndUpdate(
            emisor._id,
            { $inc: { saldo: -montoNumerico } },
            { runValidators: true, returnDocument: 'after' }
        );

        const receptorActualizado = await User.findByIdAndUpdate(
            receptor._id,
            { $inc: { saldo: montoNumerico } },
            { runValidators: true, returnDocument: 'after' }
        );

        if (!emisorActualizado || !receptorActualizado) {
            throw new Error('Error al actualizar saldos');
        }

        // Guardar TODOS los campos en la transacción
        const transferencia = new Transaction({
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
            mensaje: mensaje || ''
        });

        await transferencia.save();

        const fechaBogota = moment(transferencia.fecha).tz('America/Bogota');
        const fechaFormateada = {
            dia: fechaBogota.format('D'),
            mes: fechaBogota.format('MMMM'),
            año: fechaBogota.format('YYYY'),
            horas: fechaBogota.format('h'),
            minutos: fechaBogota.format('mm'),
            ampm: fechaBogota.format('A') === 'AM' ? 'a. m.' : 'p. m.'
        };
        
        req.session.usuario.saldo = emisorActualizado.saldo;
            
        // Guardar datos del comprobante (solo primer nombre y primer apellido)
        req.session.comprobante = {
            referencia: transferencia.referencia,
            monto: montoNumerico,
            receptorNombre: `${receptor.nombre} ${receptor.apellido}`, // Solo primer nombre y primer apellido
            receptorTelefono: receptor.telefono,
            fecha: fechaFormateada,
            mensaje: mensaje,
            de: 'Para'
        };

        if (receptor.nombre === 'Usuario' && receptor.apellido === 'Nuevo') {
            req.session.comprobante.nota = 'Usuario creado automáticamente';
        }

        res.json({ 
            success: true, 
            redirect: '/comprobante?origen=transferencia' 
        });

    } catch (error) {
        console.error('Error en transferencia:', error);
        res.status(500).json({ error: 'Error al realizar la transferencia' });
    }
});

module.exports = router;