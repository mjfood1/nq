const mongoose = require('mongoose');

const qrCodeSchema = new mongoose.Schema({
    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Nq-user',
        required: true
    },
    codigo: {
        type: String,
        required: true,
        unique: true
    },
    activo: {
        type: Boolean,
        default: true
    },
    fechaCreacion: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Nq-qrcode', qrCodeSchema);