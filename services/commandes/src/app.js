const express = require('express');
const helmet = require('helmet');
const { router: ordersRouter } = require('./routes/orders');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'commandes' });
});

app.use('/orders', ordersRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((error, req, res, next) => {
  console.error('Unhandled application error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
