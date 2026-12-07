require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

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

const allowedOrigins = (process.env.CORS_ORIGINS || 'https://localhost,capacitor://localhost,http://localhost')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
    origin: (origin, callback) => {
        // Peticiones sin Origin (apps nativas, curl, health checks)
        if (!origin) {
            return callback(null, true);
        }
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    maxAge: 86400
}));
app.use(express.json({ limit: '10kb' }));

const { requireAuth, requireAdmin } = require('./middleware/auth');

const authRoutes = require('./routes/api/auth');
const adminRoutes = require('./routes/api/admin');
const usersRoutes = require('./routes/api/users');
const dashboardRoutes = require('./routes/api/dashboard');
const movementsRoutes = require('./routes/api/movements');
const transfersRoutes = require('./routes/api/transfers');
const qrRoutes = require('./routes/api/qr');
const receiptsRoutes = require('./routes/api/receipts');
const configRoutes = require('./routes/api/config');

app.get('/', (req, res) => {
    res.json({
        success: true,
        name: 'Demo Wallet API',
        version: 'v1',
        baseUrl: '/api/v1'
    });
});

app.get('/ping', (req, res) => {
    res.send('Pong');
});

app.use('/api/v1/config', configRoutes);
app.use('/api/v1/auth', authRoutes);

app.use('/api/v1/admin', requireAuth, requireAdmin, adminRoutes);
app.use('/api/v1/users', requireAuth, usersRoutes);
app.use('/api/v1/dashboard', requireAuth, dashboardRoutes);
app.use('/api/v1/movements', requireAuth, movementsRoutes);
app.use('/api/v1/transfers', requireAuth, transfersRoutes);
app.use('/api/v1/qr', requireAuth, qrRoutes);
app.use('/api/v1/receipts', requireAuth, receiptsRoutes);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Ruta no encontrada'
    });
});

app.use((err, req, res, next) => {
    console.error('Error global:', err);

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            error: 'JSON inválido'
        });
    }

    if (err.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            error: 'El cuerpo de la petición es demasiado grande'
        });
    }

    const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;

    res.status(status).json({
        success: false,
        error: status === 500 ? 'Error interno del servidor' : err.message
    });
});

const DOMINIO = process.env.DOMINIO;

if (DOMINIO) {
    setInterval(() => {
        fetch(`${DOMINIO}/ping`)
            .catch(err => console.error('Ping Error:', err.message));
    }, 14 * 60 * 1000);
}

app.listen(PORT, () => {
    console.log(`🚀 API corriendo en PORT: ${PORT}`);
});
