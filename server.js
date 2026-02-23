require('dotenv').config({ quiet: true });
const express = require('express');
const morgan = require("morgan");

const { createHttpTerminator } = require('http-terminator');
const encryptRoutes = require('./src/routes/encrypt');
const decryptRoutes = require('./src/routes/decrypt');
const globalError = require('./src/middleware/errorMiddleware');
const correlationId = require('./src/middleware/correlationId');
const printPubKeyFp = require('./src/middleware/printPubKeyFp');
const { warmupPrivateKeys } = require('./src/utils/keyManager');

const app = express();


// Middlewares
app.use(express.json({limit: '10mb'}));
app.use(correlationId);
app.use(require('./src/middleware/requestTimeout')(60000));

// Logging in development
if (process.env.NODE_ENV === 'dev') {
  app.use(morgan('dev'));
  console.log(`mode: ${process.env.NODE_ENV}`);
}


// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    correlationId: req.correlationId
  });
});

// Routes
app.use('/encrypt', encryptRoutes);
app.use('/decrypt', decryptRoutes);
// Global Error Handler
app.use(globalError);



// Start server
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, async () => {
    await warmupPrivateKeys();
    // await printPubKeyFp();
  console.log(`## PGP_Service running on port ${PORT} ##`);
});
// ────────────────────────────────────────────────
// Graceful Shutdown
// ────────────────────────────────────────────────
const httpTerminator = createHttpTerminator({
  server,
  gracefulTerminationTimeout: 5000,  // 5 sec
});

async function gracefulShutdown(signal) {
  console.log(`${signal} received. Starting graceful shutdown...`);
  try {
    console.log('Terminating HTTP server...');
    await httpTerminator.terminate();
    console.log('HTTP server terminated (no new connections, waited for in-flight requests)');
    
    console.log('Graceful shutdown completed');
    process.exit(0);
  } catch (err) {
    console.error('Graceful shutdown failed:', err);
    process.exit(1);
  }
}
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));  // Kubernetes or docker or Pm2
process.on('SIGINT',  () => gracefulShutdown('SIGINT'));  // Ctrl+C

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', {
    name: err.name,
    message: err.message,
    stack: err.stack
  });
  gracefulShutdown('unhandledRejection').catch(() => process.exit(1));
});