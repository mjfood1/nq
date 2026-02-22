require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const methodOverride = require('method-override');
const path = require('path');

const app = express();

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
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: process.env.SECRET_SESSION_KEY || 'nequi_dark_demo',
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: { 
        secure: false,
        maxAge: 300000,
        httpOnly: true,
        sameSite: 'lax'
    }
}));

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

const authRoutes = require('./routes/auth');
const bankRoutes = require('./routes/bank');
app.use('/', authRoutes);
app.use('/', requiereLogin, bankRoutes);

app.get('/', (req, res) => {
    if (req.session.usuario) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/login');
    }
});

app.get('/offline', (req, res) => {
    res.render('offline');
});

app.get('/favicon.ico', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'assets', 'icons', '192.png'));
});

app.get('/ping', (req, res) => {
  res.send('Pong');
});

setInterval(() => {
  fetch((process.env.DOMINIO || `http://localhost:${PORT}`) + '/ping')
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