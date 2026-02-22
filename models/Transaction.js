const mongoose = require('mongoose');
const moment = require('moment-timezone');

function generarReferencia() {
    return 'M' + Math.floor(10000000 + Math.random() * 90000000).toString();
}

const transactionSchema = new mongoose.Schema({
    emisor: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Nq-user', 
        required: true 
    },
    emisorTelefono: { 
        type: String, 
        required: true 
    },
    emisorNombre: { type: String, required: true },
    emisorSegundoNombre: { type: String, default: '' },
    emisorApellido: { type: String, required: true },
    emisorSegundoApellido: { type: String, default: '' },
    receptor: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Nq-user', 
        required: true 
    },
    receptorTelefono: { 
        type: String, 
        required: true 
    },
    receptorNombre: { type: String, required: true },
    receptorSegundoNombre: { type: String, default: '' },
    receptorApellido: { type: String, required: true },
    receptorSegundoApellido: { type: String, default: '' },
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
    referencia: { 
        type: String, 
        default: generarReferencia,
        unique: true 
    },
    fecha: { 
        type: Date, 
        default: () => moment().tz('America/Bogota').toDate()
    }
});

module.exports = mongoose.model('Nq-transaction', transactionSchema);