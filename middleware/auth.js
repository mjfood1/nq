const requiereLogin = (req, res, next) => {
    if (!req.session.usuario) {
        req.session.returnTo = req.originalUrl; 
        req.session.error = 'Por favor inicia sesión primero';
        return res.redirect('/login');
    }
    next();
};

const requiereAdmin = (req, res, next) => {
    if (!req.session.usuario || req.session.usuario.role !== 'admin') {
        req.session.error = 'Acceso no autorizado';
        return res.redirect('/dashboard');
    }
    next();
};

module.exports = { requiereLogin, requiereAdmin };