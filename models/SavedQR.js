const mongoose = require('mongoose');

const savedQRSchema = new mongoose.Schema({
    usuario: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Nq-user', 
        required: true 
    },
    tipo: { 
        type: String, 
        enum: ['nequi', 'breb'], 
        required: true 
    },
    qrData: { 
        type: String, 
        required: true,
        unique: true
    },
    nombre: { 
        type: String, 
        required: true 
    },
    nequiData: {
        telefono: { type: String, default: '00002' }, // Siempre 00002 para Nequi
    },
    brebData: {
        llave: { type: String },
        bancoDestino: { type: String },
        numeroEmisor: { type: String }
    },
    vecesUsado: { 
        type: Number, 
        default: 0 
    },
    ultimoUso: { 
        type: Date 
    },
    fechaRegistro: { 
        type: Date, 
        default: Date.now 
    },
    activo: { 
        type: Boolean, 
        default: true 
    }
});

savedQRSchema.index({ usuario: 1, qrData: 1 });

module.exports = mongoose.model('Nq-savedQR', savedQRSchema);