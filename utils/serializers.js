const moment = require('moment-timezone');

moment.locale('es');

function publicUser(usuario) {
    return {
        id: usuario._id.toString(),
        nombre: usuario.nombre,
        segundoNombre: usuario.segundoNombre || '',
        apellido: usuario.apellido,
        segundoApellido: usuario.segundoApellido || '',
        telefono: usuario.telefono,
        saldo: usuario.saldo,
        role: usuario.role,
        fechaRegistro: usuario.fechaRegistro
    };
}

function joinNames(parts) {
    return parts.filter((part) => part && String(part).trim() !== '').join(' ');
}

function formatFechaBogota(fecha) {
    const f = moment(fecha).tz('America/Bogota');
    return {
        dia: f.format('D'),
        mes: f.format('MMMM'),
        año: f.format('YYYY'),
        horas: f.format('h'),
        minutos: f.format('mm'),
        ampm: f.format('A') === 'AM' ? 'a. m.' : 'p. m.'
    };
}

function buildTransferReceipt(transferencia, esEnvio) {
    const nombre = esEnvio
        ? joinNames([
            transferencia.receptorNombre,
            transferencia.receptorSegundoNombre,
            transferencia.receptorApellido,
            transferencia.receptorSegundoApellido
        ])
        : joinNames([
            transferencia.emisorNombre,
            transferencia.emisorSegundoNombre,
            transferencia.emisorApellido,
            transferencia.emisorSegundoApellido
        ]);

    return {
        tipo: esEnvio ? 'Envío realizado' : 'Envío recibido',
        de: esEnvio ? 'Para' : 'De',
        nombre,
        telefono: esEnvio ? transferencia.receptorTelefono : transferencia.emisorTelefono,
        monto: transferencia.monto,
        fecha: formatFechaBogota(transferencia.fecha),
        fechaISO: transferencia.fecha,
        referencia: transferencia.referencia,
        mensaje: transferencia.mensaje || ''
    };
}

function buildQRReceipt(transaction) {
    return {
        tipo: transaction.tipo,
        referencia: transaction.referencia,
        monto: transaction.monto,
        nombre: transaction.qrUsado?.nombre || 'Comercio',
        emisor: transaction.numeroEmisor || '',
        fecha: formatFechaBogota(transaction.fecha),
        fechaISO: transaction.fecha,
        mensaje: transaction.mensaje || '',
        ...(transaction.tipo === 'wallet'
            ? { telefono: transaction.telefonoDestino || '00002' }
            : {
                llave: transaction.llave,
                bancoDestino: transaction.bancoDestino
            })
    };
}

function serializeTransferMovement(transferencia, userId) {
    const esEnvio = transferencia.emisor.toString() === userId.toString();

    const nombreContacto = esEnvio
        ? joinNames([
            transferencia.receptorNombre,
            transferencia.receptorSegundoNombre,
            transferencia.receptorApellido,
            transferencia.receptorSegundoApellido
        ])
        : joinNames([
            transferencia.emisorNombre,
            transferencia.emisorSegundoNombre,
            transferencia.emisorApellido,
            transferencia.emisorSegundoApellido
        ]);

    return {
        id: transferencia._id.toString(),
        referencia: transferencia.referencia,
        fecha: transferencia.fecha,
        monto: transferencia.monto,
        mensaje: transferencia.mensaje || '',
        esQR: false,
        direccion: esEnvio ? 'enviado' : 'recibido',
        nombreContacto,
        telefonoContacto: esEnvio ? transferencia.receptorTelefono : transferencia.emisorTelefono
    };
}

function serializeQRMovement(transaction) {
    return {
        id: transaction._id.toString(),
        referencia: transaction.referencia,
        fecha: transaction.fecha,
        monto: transaction.monto,
        mensaje: transaction.mensaje || '',
        esQR: true,
        direccion: 'enviado',
        tipoQR: transaction.tipo,
        nombreContacto: transaction.qrUsado?.nombre || 'Comercio',
        telefonoContacto: transaction.tipo === 'wallet'
            ? (transaction.telefonoDestino || '00002')
            : undefined,
        llave: transaction.llave,
        bancoDestino: transaction.bancoDestino
    };
}

module.exports = {
    publicUser,
    formatFechaBogota,
    buildTransferReceipt,
    buildQRReceipt,
    serializeTransferMovement,
    serializeQRMovement
};
