const mongoose = require('mongoose');
const moment = require('moment-timezone');

const userSchema = new mongoose.Schema({
    nombre: { 
        type: String, 
        required: true,
        trim: true 
    },
    segundoNombre: { 
        type: String, 
        required: false,
        trim: true 
    },
    apellido: { 
        type: String, 
        required: true,
        trim: true 
    },
    segundoApellido: { 
        type: String, 
        required: false,
        trim: true 
    },
    telefono: { 
        type: String, 
        required: true, 
        unique: true,
        trim: true 
    },
    pin: { 
        type: String, 
        required: true
    },
    saldo: { 
        type: Number, 
        default: 0,
        min: 0 
    },
    role: {
        type: String,
        enum: ['admin', 'usuario'],
        default: 'usuario'
    },
    fechaRegistro: {
        type: Date,
        default: () => moment().tz('America/Bogota').toDate()
    }
});

module.exports = mongoose.model('Nq-user', userSchema);