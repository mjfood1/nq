const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const moment = require('moment-timezone');
const SavedQR = require('../models/SavedQR');
const QRTransaction = require('../models/QRTransaction');
const User = require('../models/User');

router.post('/buscar-qr', async (req, res) => {
    try {
        const { qrData } = req.body;
        
        const qrRegistrado = await SavedQR.findOne({ 
            qrData,
            usuario: req.session.usuario.id,
            activo: true
        });

        if (qrRegistrado) {
            res.json({ 
                success: true, 
                qrRegistrado: true,
                qr: qrRegistrado
            });
        } else {
            res.json({ 
                success: true, 
                qrRegistrado: false
            });
        }
    } catch (error) {
        console.error('Error buscando QR:', error);
        res.json({ success: false, message: 'Error al buscar QR' });
    }
});

router.post('/registrar-qr', async (req, res) => {
    try {
        const { tipo, qrData, nombre, llave, bancoDestino, numeroEmisor } = req.body;
        
        const existe = await SavedQR.findOne({ 
            qrData,
            usuario: req.session.usuario.id
        });
        
        if (existe) {
            return res.json({ 
                success: true, 
                qrId: existe._id,
                message: 'QR ya existente'
            });
        }
        
        const nuevoQR = new SavedQR({
            usuario: req.session.usuario.id,
            tipo,
            qrData,
            nombre,
            ...(tipo === 'wallet' ? {
                walletData: { telefono: '00002' }
            } : {
                brebData: { llave, bancoDestino, numeroEmisor }
            })
        });
        
        await nuevoQR.save();
        
        res.json({ 
            success: true, 
            qrId: nuevoQR._id,
            message: 'QR registrado exitosamente'
        });
        
    } catch (error) {
        console.error('Error registrando QR:', error);
        res.json({ success: false, message: 'Error al registrar QR' });
    }
});

router.post('/transferir-qr', async (req, res) => {
    try {
        const { tipo, monto, mensaje, qrId, telefono, llave, bancoDestino, numeroEmisor } = req.body;
        const montoNumerico = Number(monto);
        
        if (montoNumerico < 100) {
            return res.status(400).json({ error: 'El monto mínimo es $100' });
        }
        
        const emisor = await User.findById(req.session.usuario.id);
        if (!emisor) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }
        
        if (emisor.saldo < montoNumerico) {
            return res.status(400).json({ error: 'Saldo insuficiente' });
        }
        
        if (!mongoose.Types.ObjectId.isValid(qrId)) {
            return res.status(400).json({ error: 'QR inválido' });
        }

        const qrRegistrado = await SavedQR.findOne({
            _id: qrId,
            usuario: req.session.usuario.id,
            activo: true
        });
        if (!qrRegistrado) {
            return res.status(404).json({ error: 'QR no encontrado' });
        }
        
        qrRegistrado.vecesUsado += 1;
        qrRegistrado.ultimoUso = new Date();
        await qrRegistrado.save();
        
        await User.findByIdAndUpdate(
            emisor._id,
            { $inc: { saldo: -montoNumerico } }
        );
        
        const transaction = new QRTransaction({
            emisor: emisor._id,
            tipo,
            qrUsado: {
                qrData: qrRegistrado.qrData,
                nombre: qrRegistrado.nombre,
                tipo: qrRegistrado.tipo
            },
            monto: montoNumerico,
            numeroEmisor: emisor.telefono,
            ...(tipo === 'wallet' ? { telefonoDestino: telefono || '00002' } : {
                llave,
                bancoDestino
            })
        });
        
        await transaction.save();
        
        req.session.usuario.saldo = emisor.saldo - montoNumerico;
        
        const fechaBogota = moment(transaction.fecha).tz('America/Bogota');
        const fechaFormateada = {
          dia: fechaBogota.format('D'),
          mes: fechaBogota.format('MMMM'),
          año: fechaBogota.format('YYYY'),
          horas: fechaBogota.format('h'),
          minutos: fechaBogota.format('mm'),
          ampm: fechaBogota.format('A') === 'AM' ? 'a. m.' : 'p. m.'
        };
        
        req.session.comprobanteQR = {
            tipo,
            referencia: transaction.referencia,
            monto: montoNumerico,
            nombre: qrRegistrado.nombre,
            emisor: emisor.telefono,
            fecha: fechaFormateada,
            mensaje: mensaje || '',
            ...(tipo === 'wallet' ? { telefono: telefono || '00002' } : {
                llave,
                bancoDestino
            })
        };
        
        res.json({ 
            success: true, 
            redirect: '/comprobante-qr?origen=transferencia'
        });
        
    } catch (error) {
        console.error('Error en transferencia QR:', error);
        res.status(500).json({ error: 'Error al realizar la transferencia' });
    }
});

router.get('/comprobante-qr', (req, res) => {
    if (!req.session.comprobanteQR) {
        return res.redirect('/dashboard');
    }
    
    res.render('comprobante-qr', { 
        comprobante: req.session.comprobanteQR,
        usuario: req.session.usuario,
        origen: req.query.origen || 'transferencia'
    });
});

router.get('/comprobante-qr/:referencia', async (req, res) => {
    try {
        const { referencia } = req.params;
        const emisorId = req.session.usuario.id;

        const transaction = await QRTransaction.findOne({ 
            referencia: referencia,
            emisor: emisorId
        });

        if (!transaction) {
            return res.redirect('/movimientos');
        }

        const fechaBogota = moment(transaction.fecha).tz('America/Bogota');
        const fechaFormateada = {
            dia: fechaBogota.format('D'),
            mes: fechaBogota.format('MMMM'),
            año: fechaBogota.format('YYYY'),
            horas: fechaBogota.format('h'),
            minutos: fechaBogota.format('mm'),
            ampm: fechaBogota.format('A') === 'AM' ? 'a. m.' : 'p. m.'
        };

        const comprobanteData = {
            tipo: transaction.tipo,
            referencia: transaction.referencia,
            monto: transaction.monto,
            nombre: transaction.qrUsado.nombre,
            emisor: transaction.numeroEmisor || req.session.usuario.telefono,
            fecha: fechaFormateada,
            mensaje: transaction.mensaje || '', 
            ...(transaction.tipo === 'wallet' ? { telefono: transaction.telefonoDestino } : {
                llave: transaction.llave,
                bancoDestino: transaction.bancoDestino
            })
        };

        res.render('comprobante-qr', { 
            comprobante: comprobanteData,
            usuario: req.session.usuario,
            origen: 'movimientos' 
        });
    } catch (error) {
        console.error('Error cargando comprobante QR:', error);
        res.redirect('/movimientos');
    }
});

module.exports = router;