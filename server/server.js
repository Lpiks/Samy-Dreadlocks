require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');

const app = express();
const PORT = process.env.PORT || 5000;

// Trust Proxy (Required for Vercel/Heroku/etc)
app.set('trust proxy', 1);

// Security Middleware
app.use(helmet()); // Adds security headers
app.use(cors({
  origin: [
    process.env.CLIENT_URL,
    'https://samylock.netlify.app',
    'http://localhost:5173',
    'http://localhost:3000'
  ], // Allow env var + deployed client + local dev
  credentials: true
}));
app.use(express.json({ limit: '10kb' })); // Limit body size to 10kb to prevent DoS
app.use(cookieParser());
app.use(mongoSanitize()); // Prevent NoSQL Injection
app.use(hpp()); // Prevent HTTP Parameter Pollution

// Logging
app.use(morgan('dev')); // Log HTTP requests

// General security middleware handles headers and CORS.
// Specific routes (like auth, appointments) will have their own strict rate limits.

// Database Connection
const connectDB = require('./config/db');
connectDB();

const authRoute = require('./routes/auth');
const servicesRoute = require('./routes/services');
const appointmentsRoute = require('./routes/appointments');

// Routes Middleware
app.use('/api/user', authRoute);
app.use('/api/services', servicesRoute);
app.use('/api/appointments', appointmentsRoute);
app.use('/api/messages', require('./routes/messages'));
app.use('/api/products', require('./routes/products'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/gallery', require('./routes/gallery'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/logs', require('./routes/logs'));
app.use('/api/clients', require('./routes/clients'));

app.get('/', (req, res) => {
  res.send('Samy Locks API is running');
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Replace your start block with this:
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
