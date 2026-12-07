const mongoose = require('mongoose');
const moment = require('moment-timezone');

function generarReferencia() {
    return 'M' + Math.floor(10000000 + Math.random() * 90000000).toString();
}

const qrTransactionSchema = new mongoose.Schema({
    emisor: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Nq-user', 
        required: true 
    },
    tipo: { 
        type: String, 
        enum: ['wallet', 'breb'], 
        required: true 
    },
    qrUsado: {
        qrData: String,
        nombre: String,
        tipo: String
    },
    monto: { 
        type: Number, 
        required: true,
        min: 100
    },
    mensaje: {
        type: String,
        default: '',
        maxlength: 50
    },
    telefonoDestino: { 
        type: String,
        default: '00002'
    },
    llave: { type: String },
    bancoDestino: { type: String },
    numeroEmisor: { type: String },
    referencia: { 
        type: String, 
        default: generarReferencia,
        unique: true 
    },
    fecha: { 
        type: Date, 
        default: Date.now
    },
    estado: {
        type: String,
        enum: ['completada', 'pendiente', 'fallida'],
        default: 'completada'
    }
});

module.exports = mongoose.model('Nq-qrTransaction', qrTransactionSchema);