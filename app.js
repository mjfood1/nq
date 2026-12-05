require('dotenv').config();
const express = require('express');
const basicAuth = require('express-basic-auth');
const mongoose = require('mongoose');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const methodOverride = require('method-override');
const path = require('path');
const config = require('./config');

const app = express();
/*
app.use((req, res, next) => {
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Powered-By', 'Secure-Server');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});

app.use(basicAuth({
    users: { [process.env.AUTH_USER]: process.env.AUTH_PASS },
    challenge: true,
    unauthorizedResponse: 'Acceso no autorizado'
}));
*/
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || '';

const mongooseOptions = {
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
    minPoolSize: 2,
};

mongoose.connect(MONGODB_URI, mongooseOptions)
.then(() => console.log('✅ Conectado a MongoDB'))
.catch(err => console.error('❌ Error de conexión:', err));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use((req, res, next) => {
    res.locals.config = config;
    next();
});

app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: process.env.SECRET_SESSION_KEY || 'wallet_dark_demo',
    resave: false,
    saveUninitialized: false,
    rolling: true,
    store: MongoStore.create({
        mongoUrl: MONGODB_URI,
        collectionName: 'sessions',
        ttl: 300 // 5 minutos de inactividad
    }),
    cookie: { 
        secure: false,
        maxAge: 300000, // 5 minutos de inactividad
        httpOnly: true,
        sameSite: 'lax'
    }
}));

// Duración máxima absoluta de la sesión: 10 minutos desde el inicio de sesión
const SESSION_MAX_MS = 10 * 60 * 1000;

app.use((req, res, next) => {
    if (!req.session || !req.session.usuario) {
        return next();
    }

    // Si la sesión viene de antes de este cambio, se toma este momento como inicio
    if (!req.session.createdAt) {
        req.session.createdAt = Date.now();
    }

    if (Date.now() - req.session.createdAt >= SESSION_MAX_MS) {
        return req.session.destroy((error) => {
            if (error) {
                console.error('Error cerrando sesión por tiempo máximo:', error);
            }
            res.clearCookie('connect.sid');
            res.redirect('/login');
        });
    }

    next();
});

app.use((req, res, next) => {
    res.locals.usuario = req.session.usuario || null;
    res.locals.error = req.session.error;
    res.locals.success = req.session.success;
    delete req.session.error;
    delete req.session.success;
    next();
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const { requiereLogin } = require('./middleware/auth'); 

app.get('/favicon.ico', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'assets', 'icons', '192.png'));
});
app.get('/offline', (req, res) => {
    res.render('offline');
});
app.get('/ping', (req, res) => {
  res.send('Pong');
});

const authRoutes = require('./routes/auth');
const bankRoutes = require('./routes/bank');
const qrRoutes = require('./routes/qr');
app.use('/', authRoutes);
app.use('/', requiereLogin, bankRoutes);
app.use('/', requiereLogin, qrRoutes);

app.get('/', (req, res) => {
    if (req.session.usuario) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/login');
    }
});

setInterval(() => {
  fetch(`${process.env.DOMINIO || ''}/ping`)
    .then(res => { /* console.log('Ping OK'); */ })
    .catch(err => console.error('Ping Error:', err.message));
}, 14 * 60 * 1000);

app.use((err, req, res, next) => {
    console.error('Error global:', err);
    res.status(500).render('error', {
        error: 'Ocurrió un error inesperado. Por favor intenta de nuevo.'
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en PORT: ${PORT}`);
});